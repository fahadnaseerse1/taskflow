import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from './auth-context'
import { api, TOKEN_KEY } from '../lib/api'
import { queryClient } from '../lib/queryClient'
import { hasAdminPower } from '../lib/roles'
import type { AuthResponse, User } from '../types'

const RIGHTS_PREFIX = 'accessRights'

const ALL_RIGHTS: Record<string, string[]> = {
  tasks: ['create', 'view-all', 'update-any', 'assign-any', 'delete-any'],
  users: ['view', 'create', 'edit', 'reset-password', 'deactivate', 'change-role'],
  roles: ['view', 'create', 'edit', 'delete'],
  activity: ['view'],
}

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
    // storage not available
  }
}

function buildRights(held: string[]) {
  const rights: Record<string, Record<string, boolean>> = {}

  for (const group of Object.keys(ALL_RIGHTS)) {
    rights[group] = {}
    for (const action of ALL_RIGHTS[group]) {
      rights[group][action] = held.includes(`${group}:${action}`)
    }
  }

  for (const key of held) {
    const parts = key.split(':')
    if (parts[0] === 'custom' && parts.length >= 3) {
      const group = parts[1]
      if (!rights[group]) rights[group] = {}
      rights[group][parts.slice(2).join(':')] = true
    }
  }

  return rights
}

function clearRights() {
  const stale: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && (key === RIGHTS_PREFIX || key.startsWith(`${RIGHTS_PREFIX}.`))) {
      stale.push(key)
    }
  }
  stale.forEach((key) => localStorage.removeItem(key))
}

// Only for display. The server checks the real rights on every request.
function saveRights(held: string[] | null) {
  try {
    clearRights()
    if (!held) return
    const rights = buildRights(held)
    for (const group of Object.keys(rights)) {
      localStorage.setItem(`${RIGHTS_PREFIX}.${group}`, JSON.stringify(rights[group]))
    }
  } catch {
    // storage not available
  }
}

async function loadUser(): Promise<User> {
  const [profile, me] = await Promise.all([
    api.get<User>('/users/me'),
    api.get<{ permissions: string[] }>('/auth/me'),
  ])
  saveRights(me.data.permissions)
  return { ...profile.data, permissions: me.data.permissions }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => readToken() !== null)

  useEffect(() => {
    if (!readToken()) return
    let cancelled = false

    loadUser()
      .then((loaded) => {
        if (!cancelled) setUser(loaded)
      })
      .catch(() => {
        saveToken(null)
        saveRights(null)
      })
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
    setUser(await loadUser())
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { data } = await api.post<AuthResponse>('/auth/register', {
        name,
        email,
        password,
      })
      saveToken(data.accessToken)
      setUser(await loadUser())
    },
    [],
  )

  const logout = useCallback(() => {
    saveToken(null)
    saveRights(null)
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
