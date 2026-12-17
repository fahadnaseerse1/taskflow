import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { isSuperAdmin } from '../lib/roles'

export default function ProtectedRoute({
  children,
  permission,
  superAdminOnly = false,
}: {
  children: ReactNode
  permission?: string
  superAdminOnly?: boolean
}) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <p className="p-8 text-muted">Loading…</p>
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (superAdminOnly && !isSuperAdmin(user.role)) {
    return <Navigate to="/" replace />
  }
  if (permission && !user.permissions?.includes(permission)) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}