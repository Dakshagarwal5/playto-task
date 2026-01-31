import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useUser } from '../App'

export default function PostCard({ post, onLikeUpdate }) {
  const { user } = useUser()
  const [liking, setLiking] = useState(false)
  const liked = post.liked_by_me
  const count = post.like_count ?? 0

  const toggleLike = async (e) => {
    e.preventDefault()
    if (!user || liking) return
    setLiking(true)
    const prevLiked = liked
    const prevCount = count
    if (onLikeUpdate) onLikeUpdate(post.id, !liked, liked ? count - 1 : count + 1)
    try {
      if (liked) {
        await api.likes.unlikePost(post.id)
        if (onLikeUpdate) onLikeUpdate(post.id, false, count - 1)
      } else {
        await api.likes.post(post.id)
        if (onLikeUpdate) onLikeUpdate(post.id, true, count + 1)
      }
    } catch (err) {
      if (onLikeUpdate) onLikeUpdate(post.id, prevLiked, prevCount)
    } finally {
      setLiking(false)
    }
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-slate-800 whitespace-pre-wrap">{post.text}</p>
          <p className="mt-2 text-sm text-slate-500">
            by <span className="font-medium text-slate-700">@{post.author?.username ?? '?'}</span>
            {' · '}
            <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleString()}</time>
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={toggleLike}
          disabled={!user || liking}
          className={`flex items-center gap-1 text-sm font-medium rounded-lg px-2 py-1 transition-colors ${
            liked ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:bg-slate-100'
          } disabled:opacity-50`}
          aria-pressed={liked}
        >
          ♥ {count}
        </button>
        <Link
          to={`/post/${post.id}`}
          className="text-sm text-slate-600 hover:text-brand-600"
        >
          {post.comment_count ?? 0} comments
        </Link>
      </div>
    </article>
  )
}
