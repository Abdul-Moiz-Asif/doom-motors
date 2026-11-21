import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('doom-user') || 'null')
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('doom-token'))

  const persistSession = useCallback((session) => {
    setUser(session.user)
    setToken(session.token)
    localStorage.setItem('doom-user', JSON.stringify(session.user))
    localStorage.setItem('doom-token', session.token)
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    persistSession(data)
    return data.user
  }, [persistSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    persistSession(data)
    return data.user
  }, [persistSession])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('doom-user')
    localStorage.removeItem('doom-token')
  }, [])

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('doom-token')) return null
    const { data } = await api.get('/auth/me')
    setUser(data.user)
    localStorage.setItem('doom-user', JSON.stringify(data.user))
    return data.user
  }, [])

  useEffect(() => {
    if (!token) return
    refreshUser().catch(() => logout())
  }, [token, refreshUser, logout])

  const value = useMemo(
    () => ({ user, token, login, register, logout, refreshUser }),
    [user, token, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
