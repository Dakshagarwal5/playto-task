from collections import defaultdict
from rest_framework import generics, status
from rest_framework.response import Response
from django.db.models import Count, Exists, OuterRef, Prefetch
from django.shortcuts import get_object_or_404

from .models import Post, Comment
from .serializers import (
    PostListSerializer,
    PostDetailSerializer,
    PostCreateSerializer,
    CommentCreateSerializer,
)
from apps.likes.models import PostLike, CommentLike


def _post_liked_by_me(user):
    if user and user.is_authenticated:
        return Exists(PostLike.objects.filter(post=OuterRef('pk'), user=user))
    return Exists(PostLike.objects.none())


def _comment_liked_by_me(user):
    if user and user.is_authenticated:
        return Exists(CommentLike.objects.filter(comment=OuterRef('pk'), user=user))
    return Exists(CommentLike.objects.none())


def _build_comment_tree(flat_comments):
    """Build nested structure in memory. Each comment gets reply_list."""
    by_parent = defaultdict(list)
    for c in flat_comments:
        by_parent[c.parent_id].append(c)
    for c in flat_comments:
        c.reply_list = by_parent.get(c.id, [])
    return by_parent.get(None, [])


class PostListCreateView(generics.ListCreateAPIView):
    """List posts (with like_count, comment_count) or create a post."""
    queryset = Post.objects.all()

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return PostCreateSerializer
        return PostListSerializer

    def get_queryset(self):
        qs = (
            Post.objects
            .select_related('author')
            .annotate(
                like_count=Count('likes', distinct=True),
                liked_by_me=_post_liked_by_me(self.request.user),
                comment_count=Count('comments', distinct=True),
            )
        )
        return qs


class PostDetailView(generics.RetrieveAPIView):
    """Single post with full nested comment tree. No N+1: flat fetch + tree in Python."""
    serializer_class = PostDetailSerializer

    def get_queryset(self):
        user = self.request.user
        # Prefetch all comments for this post in one query (no N+1)
        prefetch_comments = Prefetch(
            'comments',
            queryset=Comment.objects
            .select_related('author')
            .annotate(
                like_count=Count('likes'),
                liked_by_me=_comment_liked_by_me(user),
            )
            .order_by('created_at'),
        )
        return (
            Post.objects
            .select_related('author')
            .prefetch_related(prefetch_comments)
            .annotate(
                like_count=Count('likes', distinct=True),
                liked_by_me=_post_liked_by_me(user),
            )
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        flat = list(instance.comments.all())
        instance.comment_list = _build_comment_tree(flat)
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class CommentCreateView(generics.CreateAPIView):
    serializer_class = CommentCreateSerializer

    def get_queryset(self):
        return Comment.objects.all()
