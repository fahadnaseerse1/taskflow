import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useCreateUser } from '../hooks/useAdminUsers'
import { useRoles } from '../hooks/useRoles'
import { getErrorMessage } from '../lib/errors'

const fieldClass =
  'min-h-11 w-full rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc'

export default function UserFormDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const createUser = useCreateUser()
  const { data: roles } = useRoles()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [chosenRoleId, setChosenRoleId] = useState('')
  const [error, setError] = useState('')

  // The plain User role is the default choice
  const defaultRoleId =
    roles?.find((r) => r.name === 'User')?.id ?? roles?.[0]?.id ?? ''
  const roleId = chosenRoleId || defaultRoleId

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!roleId) {
      setError('Choose a role first.')
      return
    }
    createUser.mutate(
      { name: name.trim(), email: email.trim().toLowerCase(), password, roleId },
      {
        onSuccess: onClose,
        onError: (err) => setError(getErrorMessage(err)),
      },
    )
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="new-user-title"
      className="m-auto w-[min(30rem,calc(100%-2rem))] rounded-xl border border-line bg-page p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id="new-user-title" className="mb-4 text-xl font-bold">
        New user
      </h2>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="new-user-name" className="text-sm font-medium">Name</label>
          <input
            id="new-user-name"
            required
            minLength={2}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="new-user-email" className="text-sm font-medium">Email</label>
          <input
            id="new-user-email"
            type="email"
            required
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="new-user-password" className="text-sm font-medium">Password</label>
          <input
            id="new-user-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldClass}
          />
          <span className="text-xs text-muted">At least 8 characters</span>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="new-user-role" className="text-sm font-medium">Role</label>
          <select
            id="new-user-role"
            value={roleId}
            onChange={(e) => setChosenRoleId(e.target.value)}
            className={fieldClass}
          >
            {(roles ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.permissions.length} rights)
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-lg border border-line px-4 py-2 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createUser.isPending}
            className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink disabled:opacity-60"
          >
            {createUser.isPending ? 'Creating…' : 'Create user'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
