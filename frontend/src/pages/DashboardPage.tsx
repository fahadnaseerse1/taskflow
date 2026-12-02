import ThemeToggle from '../components/ThemeToggle'
import { useAuth } from '../context/useAuth'

export default function DashboardPage() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-side px-6 py-3">
        <h1 className="text-xl font-bold text-acc">TaskFlow</h1>
        <div className="flex flex-wrap items-center gap-3">
          <ThemeToggle />
          <span className="text-sm text-muted">
            {user?.name} ({user?.role})
          </span>
          <button
            onClick={logout}
            className="min-h-11 rounded-lg border border-line px-4 py-2 text-sm font-semibold"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="p-6">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <p className="mt-2 text-muted">Your tasks will appear here.</p>
      </main>
    </div>
  )
}