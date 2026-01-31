import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect, createContext, useContext } from 'react'
import { api } from './api'
import Layout from './components/Layout'
import Feed from './components/Feed'
import PostDetail from './components/PostDetail'
import Auth from './components/Auth'

const UserContext = createContext(null)

export function useUser() {
  return useContext(UserContext)
}

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.request('/api/auth/csrf/').catch(() => {})
    api.auth.me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (username, password) => {
    const u = await api.auth.login(username, password)
    setUser(u)
    return u
  }

  const register = async (username, password) => {
    const u = await api.auth.register(username, password)
    setUser(u)
    return u
  }

  const logout = async () => {
    await api.auth.logout()
    setUser(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-slate-500">Loading…</div>
      </div>
    )
  }

  return (
    <UserContext.Provider value={{ user, login, register, logout }}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Feed />} />
          <Route path="post/:id" element={<PostDetail />} />
          <Route path="login" element={user ? <Navigate to="/" replace /> : <Auth />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </UserContext.Provider>
  )
}
