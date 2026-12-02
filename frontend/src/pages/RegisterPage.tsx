import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../lib/errors'

const inputClass =
  'min-h-11 w-full rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc'

export default function RegisterPage() {
  const { user, register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(name, email, password)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-4 text-ink">
      <div className="w-full max-w-sm rounded-xl border border-line bg-side p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-acc">TaskFlow</h1>
          <ThemeToggle />
        </div>
        <h2 className="mb-4 text-lg font-semibold">Create your account</h2>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="name" className="text-sm font-medium">Name</label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            <span className="text-xs text-muted">At least 8 characters</span>
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-ink">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink disabled:opacity-60"
          >
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-acc underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  )
}