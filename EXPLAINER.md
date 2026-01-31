# EXPLAINER — How It Works

## 1. The Tree: Nested Comments

### How nested comments are modeled

- **Post** has many **Comment** (via `comments`).
- **Comment** has an optional **parent** (self-referential FK).  
  - `parent is None` → top-level comment.  
  - `parent` set → reply to that comment.  
- Replies can have their own replies, so nesting is unlimited (Reddit-style).

### How they are fetched efficiently

For a single post detail we:

1. **One query for the post**  
   `Post.objects.select_related('author').prefetch_related(...).annotate(...).get(pk=...)`

2. **One query for all comments of that post**  
   Using `Prefetch('comments', queryset=Comment.objects.select_related('author').annotate(like_count=..., liked_by_me=...).order_by('created_at'))`.  
   So we get a **flat list** of comments for that post, with author and like info, in one go.

3. **Build the tree in Python**  
   We do **not** query per comment. We have a flat list; we group by `parent_id` and attach `reply_list` on each comment, then set `post.comment_list = roots` (comments with `parent_id is None`).  
   The serializer then walks this tree (using `comment_list` and each comment’s `reply_list`) and outputs nested JSON. No extra DB hits.

### How N+1 is avoided

- **Posts list:**  
  `select_related('author')` + `annotate(like_count=Count('likes'), comment_count=Count('comments'), liked_by_me=Exists(...))`.  
  No per-post or per-comment queries.

- **Post detail:**  
  One query for the post (with `select_related('author')` and annotates for post likes).  
  One prefetch for **all** comments of that post (with `select_related('author')` and annotates for comment likes).  
  Tree is built in memory from that flat list.  
  So: **2 queries total** for post + full comment tree, regardless of depth or number of comments.

---

## 2. The Math: Last-24h Leaderboard

### Rule

- **Karma** is earned by the **author** of the post/comment when someone likes it:  
  - Like on **post** → **+5** karma for the **post author**.  
  - Like on **comment** → **+1** karma for the **comment author**.
- Leaderboard = top 5 users by karma **earned in the last 24 hours only**.
- We **do not** store daily karma on the User model; we compute it from like activity (timestamped `PostLike` and `CommentLike`).

### Exact Django QuerySet

```python
from django.utils import timezone
from django.db.models import Count, Q, F, Value, IntegerField
from django.db.models.functions import Coalesce

cutoff = timezone.now() - timezone.timedelta(hours=24)

User.objects.annotate(
    post_like_count=Coalesce(
        Count('posts__likes', filter=Q(posts__likes__created_at__gte=cutoff), distinct=True),
        Value(0), output_field=IntegerField(),
    ),
    comment_like_count=Coalesce(
        Count('comments__likes', filter=Q(comments__likes__created_at__gte=cutoff), distinct=True),
        Value(0), output_field=IntegerField(),
    ),
).annotate(
    karma_24h=F('post_like_count') * 5 + F('comment_like_count') * 1,
).order_by('-karma_24h')[:5]
```

- `posts__likes`: likes **on** this user’s posts (so karma goes to the post author).  
- `comments__likes`: likes **on** this user’s comments (karma to the comment author).  
- Both counts are restricted to `created_at >= cutoff` (last 24h).  
- `karma_24h` is computed in the DB; we slice to top 5. No daily karma field on User.

### Equivalent SQL idea

Conceptually the DB is doing something like: for each user, count rows in `posts_postlike` where `post_id` is in the user’s posts and `created_at >= cutoff`, and count rows in `posts_commentlike` (via `comments`) where `comment_id` is in the user’s comments and `created_at >= cutoff`; then `karma_24h = 5 * post_count + 1 * comment_count`, order by `karma_24h` desc, limit 5.

---

## 3. The AI Audit: One Bug We Fixed

### What was wrong

The **leaderboard** was initially implemented by counting **the user’s own like activity** instead of **likes received on their content**:

- We used `Count('post_likes', filter=...)` and `Count('comment_likes', filter=...)`.  
  That counts “likes **given** by this user” (their `PostLike` and `CommentLike` rows).
- So we were ranking users by “how many things they liked in the last 24h”, not by “how much karma they **earned**” (likes on their posts and comments).

That is a **semantic bug**: the spec says “Like on Post → +5 Karma” and “Like on Comment → +1 Karma” for the **author** of the post/comment, and the leaderboard must show “Top 5 users **based on Karma earned**”. So karma must be attributed to the **author** of the liked object, not the liker.

### Why it’s the kind of mistake an AI might make

- The model has both “user’s post_likes” and “user’s posts’ likes”; it’s easy to pick the wrong relation when writing the annotate.
- “Karma” can be misread as “activity” (likes given) instead of “reputation” (likes received). An AI might mirror the relation names (`post_likes`, `comment_likes`) without checking the product rule.

### How we fixed it

- **Karma = likes on this user’s content.**  
  So we count:
  - **Likes on this user’s posts:** `posts__likes` with `posts__likes__created_at__gte=cutoff`.
  - **Likes on this user’s comments:** `comments__likes` with `comments__likes__created_at__gte=cutoff`.
- We kept the same formula: `karma_24h = 5 * post_like_count + 1 * comment_like_count`, but now both counts are “likes **on** this user’s posts/comments” in the last 24h.
- We added tests in `apps.leaderboard.tests` that:
  - Create a post and a comment, have other users like them, and assert the **authors** get +5 and +1 in the leaderboard.
  - Move a like’s `created_at` to older than 24h and assert that user’s karma_24h is 0.

So: the bug was **wrong relation for karma** (liker vs author); the fix was to use **`posts__likes`** and **`comments__likes`** and to verify with tests.
