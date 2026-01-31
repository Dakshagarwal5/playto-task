import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useUser } from '../App'
import PostCard from './PostCard'

export default function Feed() {
  const { user } = useUser()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [newText, setNewText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchPosts = () => {
    api.posts.list()
      .then(setPosts)
      .catch(() => setPosts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const createPost = async (e) => {
    e.preventDefault()
    if (!user || !newText.trim()) return
    setSubmitting(true)
    try {
      await api.posts.create(newText.trim())
      setNewText('')
      fetchPosts()
    } catch (err) {
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleLikeUpdate = (postId, liked, count) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, liked_by_me: liked, like_count: count } : p
      )
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-slate-500">Loading feed…</div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Community Feed</h1>

      {user && (
        <form onSubmit={createPost} className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <textarea
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Write a post…"
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 resize-none"
            required
          />
          <div className="mt-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-brand-600 text-white px-4 py-2 font-medium hover:bg-brand-700 disabled:opacity-50"
            >
              Post
            </button>
          </div>
        </form>
      )}

      <ul className="space-y-6">
        {posts.length
          ? posts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} onLikeUpdate={handleLikeUpdate} />
              </li>
            ))
          : <li className="text-slate-500 text-center py-8">No posts yet. Be the first!</li>
        }
      </ul>
    </div>
  )
}
