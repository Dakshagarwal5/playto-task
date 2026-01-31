import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api'
import { useUser } from '../App'
import CommentList from './CommentList'

export default function PostDetail() {
  const { id } = useParams()
  const { user } = useUser()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [liking, setLiking] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const fetchPost = () => {
    api.posts.get(id)
      .then(setPost)
      .catch(() => setPost(null))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchPost()
  }, [id])

  const toggleLike = async () => {
    if (!user || liking || !post) return
    setLiking(true)
    const prevLiked = post.liked_by_me
    const prevCount = post.like_count
    setPost((p) => p ? { ...p, liked_by_me: !p.liked_by_me, like_count: p.like_count + (p.liked_by_me ? -1 : 1) } : p)
    try {
      if (post.liked_by_me) await api.likes.unlikePost(post.id)
      else await api.likes.post(post.id)
    } catch {
      setPost((p) => p ? { ...p, liked_by_me: prevLiked, like_count: prevCount } : p)
    } finally {
      setLiking(false)
    }
  }

  const submitComment = async (e) => {
    e.preventDefault()
    if (!user || !commentText.trim() || !post) return
    setSubmitting(true)
    try {
      await api.posts.comments.create(post.id, replyTo?.id ?? null, commentText.trim())
      setCommentText('')
      setReplyTo(null)
      fetchPost()
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-slate-500">Loading post…</div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="text-slate-500 text-center py-12">
        Post not found. <Link to="/" className="text-brand-600 hover:underline">Back to feed</Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Link to="/" className="text-sm text-brand-600 hover:underline mb-4 inline-block">
        ← Back to feed
      </Link>
      <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm mb-6">
        <p className="text-slate-800 whitespace-pre-wrap text-lg">{post.text}</p>
        <p className="mt-3 text-sm text-slate-500">
          by <span className="font-medium text-slate-700">@{post.author?.username ?? '?'}</span>
          {' · '}
          <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleString()}</time>
        </p>
        <div className="mt-4 flex items-center gap-4">
          <button
            type="button"
            onClick={toggleLike}
            disabled={!user || liking}
            className={`flex items-center gap-1 text-sm font-medium rounded-lg px-3 py-1.5 transition-colors ${
              post.liked_by_me ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:bg-slate-100'
            } disabled:opacity-50`}
            aria-pressed={post.liked_by_me}
          >
            ♥ {post.like_count}
          </button>
        </div>
      </article>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-800 mb-4">Comments</h2>
        {user ? (
          <form onSubmit={submitComment} className="mb-6">
            {replyTo && (
              <p className="text-sm text-slate-600 mb-2">
                Replying to @{replyTo.author?.username}
                <button type="button" onClick={() => setReplyTo(null)} className="ml-2 text-brand-600 hover:underline">
                  cancel
                </button>
              </p>
            )}
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={replyTo ? 'Write a reply…' : 'Write a comment…'}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 resize-none"
              required
            />
            <div className="mt-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-brand-600 text-white px-4 py-2 font-medium hover:bg-brand-700 disabled:opacity-50"
              >
                {replyTo ? 'Reply' : 'Comment'}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-slate-500 text-sm mb-4">Log in to comment.</p>
        )}
        <CommentList comments={post.comments ?? []} onReply={setReplyTo} onCommentUpdate={fetchPost} />
      </section>
    </div>
  )
}
