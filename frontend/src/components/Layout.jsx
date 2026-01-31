import { Outlet, Link } from 'react-router-dom'
import { useUser } from '../App'
import Leaderboard from './Leaderboard'

export default function Layout() {
  const { user, logout } = useUser()

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 border-r border-slate-200 bg-white p-4 flex flex-col">
        <Link to="/" className="text-xl font-bold text-brand-600 mb-6">
          Playto Feed
        </Link>
        <nav className="space-y-1">
          <Link
            to="/"
            className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            Feed
          </Link>
          {user ? (
            <>
              <span className="block px-3 py-2 text-sm text-slate-500">
                @{user.username}
              </span>
              <button
                onClick={logout}
                className="block w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              Log in
            </Link>
          )}
        </nav>
        <div className="mt-8 flex-1">
          <Leaderboard />
        </div>
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
