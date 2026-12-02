import { useAuth } from '../context/useAuth'
import ThemeToggle from './ThemeToggle'

export default function Sidebar() {
  const { user, logout } = useAuth()

  return (
    <aside className="flex flex-wrap items-center gap-3 border-b border-line bg-side p-4 md:min-h-screen md:w-60 md:flex-none md:flex-col md:items-stretch md:border-b-0 md:border-r md:p-6">
      <div className="text-xl font-bold text-acc md:mb-4">TaskFlow</div>

      <nav className="hidden md:block" aria-label="Main">
        <span
          aria-current="page"
          className="block rounded-lg bg-acc px-3 py-2.5 text-sm font-semibold text-acc-ink"
        >
          Dashboard
        </span>
      </nav>

      <div className="ml-auto flex flex-wrap items-center gap-3 md:ml-0 md:mt-auto md:flex-col md:items-stretch">
        <ThemeToggle />
        <p className="text-sm text-muted">
          {user?.name} ({user?.role})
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