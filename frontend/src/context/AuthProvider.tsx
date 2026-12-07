import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { api, TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { hasAdminPower } from '../lib/roles'
import type { AuthResponse, User } from '../types'

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage can be unavailable; the session will last until refresh
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => readToken() !== null)

  // Restore the session after a page refresh
  useEffect(() => {
    if (!readToken()) return
    let cancelled = false
    api
      .get<User>('/users/me')
      .then(({ data }) => {
        if (!cancelled) setUser(data)
      })
      .catch(() => saveToken(null))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password })
    saveToken(data.accessToken)
    setUser(data.user)
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { data } = await api.post<AuthResponse>('/auth/register', {
        name,
        email,
        password,
      })
      saveToken(data.accessToken)
      setUser(data.user)
    },
    [],
  )

  const logout = useCallback(() => {
    saveToken(null)
    setUser(null)
    queryClient.clear()
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin: hasAdminPower(user?.role),
      login,
      register,
      logout,
    }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}