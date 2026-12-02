import { useMutation } from '@tanstack/react-query'
import ThemeToggle from './components/ThemeToggle'
import { api } from './lib/api'
import type { AuthResponse } from './types'

export default function App() {
  const login = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<AuthResponse>('/auth/login', {
        email: 'ali@test.com',
        password: 'Password123',
      })
      return data
    },
  })

  return (
    <div className="min-h-screen bg-page p-8 text-ink flex flex-col gap-4 items-start">
      <h1 className="text-3xl font-bold text-acc">TaskFlow</h1>
      <ThemeToggle />
      <button
        onClick={() => login.mutate()}
        className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink"
      >
        Test API login
      </button>
      {login.isPending && <p className="text-muted">Connecting…</p>}
      {login.isError && <p className="text-muted">Failed: {login.error.message}</p>}
      {login.data && (
        <p className="text-muted">
          Connected as {login.data.user.name} ({login.data.user.role})
        </p>
      )}
    </div>
  )
}