import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Leaderboard() {
  const [data, setData] = useState({ leaderboard: [] })
  const [loading, setLoading] = useState(true)

  const fetchLeaderboard = () => {
    api.leaderboard()
      .then(setData)
      .catch(() => setData({ leaderboard: [] }))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchLeaderboard()
    const interval = setInterval(fetchLeaderboard, 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  if (loading) return <div className="text-sm text-slate-500">Loading leaderboard…</div>

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="font-semibold text-slate-800 mb-3">Top 5 (24h karma)</h2>
      <ul className="space-y-2">
        {data.leaderboard?.length
          ? data.leaderboard.map(({ rank, username, karma_24h }) => (
              <li key={rank} className="flex justify-between text-sm">
                <span className="text-slate-600">#{rank} {username}</span>
                <span className="font-medium text-brand-600">{karma_24h} karma</span>
              </li>
            ))
          : <li className="text-sm text-slate-500">No activity in last 24h</li>
        }
      </ul>
    </div>
  )
}
