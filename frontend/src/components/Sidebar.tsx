import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { isSuperAdmin } from '../lib/roles'
import ThemeToggle from './ThemeToggle'

const linkBase =
  'flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium'

function navClass({ isActive }: { isActive: boolean }) {
  return `${linkBase} ${
    isActive ? 'bg-acc font-semibold text-acc-ink' : 'text-muted hover:bg-line'
  }`
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const superAdmin = isSuperAdmin(user?.role)
  const canSeeActivity = user?.permissions?.includes('activity:view') ?? false

  return (
    <aside className="flex flex-wrap items-center gap-3 border-b border-line bg-side p-4 md:min-h-screen md:w-60 md:flex-none md:flex-col md:items-stretch md:border-b-0 md:border-r md:p-6">
      <div className="text-xl font-bold text-acc md:mb-4">TaskFlow</div>

      <nav aria-label="Main" className="flex flex-wrap gap-1 md:flex-col">
        <NavLink to="/" end className={navClass}>
          Dashboard
        </NavLink>

        {(superAdmin || canSeeActivity) && (
          <p className="mt-2 hidden px-3 text-xs font-semibold uppercase tracking-wide text-muted md:block">
            Administration
          </p>
        )}
        {superAdmin && (
          <NavLink to="/admin/users" className={navClass}>
            Users
          </NavLink>
        )}
        {canSeeActivity && (
          <NavLink to="/admin/activity" className={navClass}>
            Activity log
          </NavLink>
        )}
        {superAdmin && (
          <NavLink to="/admin/roles" className={navClass}>
            Roles &amp; access
          </NavLink>
        )}
      </nav>

      <div className="ml-auto flex flex-wrap items-center gap-3 md:ml-0 md:mt-auto md:flex-col md:items-stretch">
        <ThemeToggle />
        <p className="text-sm text-muted">
          {user?.name} ({user?.accessRole?.name ?? user?.role})
        </p>
        <button
          onClick={logout}
          className="min-h-11 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}