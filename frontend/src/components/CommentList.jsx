import { useState } from 'react'
import { api } from '../api'
import { useUser } from '../App'

function CommentItem({ comment, depth = 0, onReply, onCommentUpdate }) {
  const { user } = useUser()
  const [liking, setLiking] = useState(false)
  const liked = comment.liked_by_me
  const count = comment.like_count ?? 0

  const toggleLike = async (e) => {
    e.preventDefault()
    if (!user || liking) return
    setLiking(true)
    try {
      if (liked) await api.likes.unlikeComment(comment.id)
      else await api.likes.comment(comment.id)
      onCommentUpdate?.()
    } finally {
      setLiking(false)
    }
  }

  const maxDepth = 8
  const marginLeft = depth < maxDepth ? depth * 16 : 0

  return (
    <div className="border-l-2 border-slate-200 pl-4 py-2" style={{ marginLeft: marginLeft ? 0 : undefined }}>
      <div className="rounded-lg bg-slate-50 p-3">
        <p className="text-slate-800 text-sm whitespace-pre-wrap">{comment.text}</p>
        <p className="mt-1 text-xs text-slate-500">
          @{comment.author?.username ?? '?'}
          {' · '}
          <time>{new Date(comment.created_at).toLocaleString()}</time>
        </p>
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={toggleLike}
            disabled={!user || liking}
            className={`text-xs font-medium rounded px-1.5 py-0.5 ${
              liked ? 'text-brand-600 bg-brand-50' : 'text-slate-600 hover:bg-slate-200'
            } disabled:opacity-50`}
          >
            ♥ {count}
          </button>
          {user && (
            <button
              type="button"
              onClick={() => onReply?.(comment)}
              className="text-xs text-slate-600 hover:text-brand-600"
            >
              Reply
            </button>
          )}
        </div>
      </div>
      {(comment.replies?.length ?? 0) > 0 && (
        <div className="mt-2 space-y-2">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              onReply={onReply}
              onCommentUpdate={onCommentUpdate}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function CommentList({ comments, onReply, onCommentUpdate }) {
  if (!comments?.length) {
    return <p className="text-slate-500 text-sm">No comments yet.</p>
  }

  return (
    <ul className="space-y-2">
      {comments.map((c) => (
        <li key={c.id}>
          <CommentItem
            comment={c}
            onReply={onReply}
            onCommentUpdate={onCommentUpdate}
          />
        </li>
      ))}
    </ul>
  )
}
