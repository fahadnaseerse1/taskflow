import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import StatCard from '../components/StatCard'
import UserFormDialog from '../components/UserFormDialog'
import UsersTable from '../components/UsersTable'
import { useAuth } from '../context/useAuth'
import {
  useAdminUsers,
  useChangeRole,
  useSetActive,
} from '../hooks/useAdminUsers'
import { useRoles } from '../hooks/useRoles'
import { getErrorMessage } from '../lib/errors'

export default function UsersPage() {
  const { user: me } = useAuth()
  const { data: users, isPending, isError, error, refetch } = useAdminUsers()
  const { data: roles } = useRoles()
  const changeRole = useChangeRole()
  const setActive = useSetActive()

  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [actionError, setActionError] = useState('')

  const busy = changeRole.isPending || setActive.isPending
  const onFail = (err: unknown) => setActionError(getErrorMessage(err))

  const q = query.trim().toLowerCase()
  const visible = (users ?? []).filter(
    (u) =>
      (roleFilter === 'ALL' || u.roleId === roleFilter) &&
      (q === '' ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)),
  )

  const total = users?.length ?? 0
  const active = users?.filter((u) => u.isActive).length ?? 0
  const admins =
    users?.filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN').length ?? 0

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">Users</h1>
            <p className="text-muted">Create people, change their role and switch accounts on or off.</p>
          </div>
          <button
            onClick={() => setCreating(true)}
            className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink"
          >
            + New user
          </button>
        </div>

        {actionError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-side px-4 py-3"
          >
            <p className="text-sm font-medium">{actionError}</p>
            <button
              onClick={() => setActionError('')}
              className="min-h-11 rounded-lg border border-line px-3 py-2 text-sm font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {isPending && <p className="text-muted">Loading users…</p>}

        {isError && (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p>{getErrorMessage(error)}</p>
            <button
              onClick={() => refetch()}
              className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink"
            >
              Try again
            </button>
          </div>
        )}

        {users && me && (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Total users" value={total} />
              <StatCard label="Active" value={active} />
              <StatCard label="Inactive" value={total - active} />
              <StatCard label="Admins" value={admins} />
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="min-w-48 flex-1">
                <label htmlFor="user-search" className="sr-only">
                  Search users
                </label>
                <input
                  id="user-search"
                  type="search"
                  placeholder="Search by name or email"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc"
                />
              </div>
              <div>
                <label htmlFor="role-filter" className="sr-only">
                  Filter by role
                </label>
                <select
                  id="role-filter"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="min-h-11 rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc"
                >
                  <option value="ALL">All roles</option>
                  {(roles ?? []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <UsersTable
              users={visible}
              roles={roles ?? []}
              currentUserId={me.id}
              busy={busy}
              onChangeRole={(u, roleId) => {
                setActionError('')
                changeRole.mutate({ id: u.id, roleId }, { onError: onFail })
              }}
              onToggleActive={(u) => {
                if (
                  u.isActive &&
                  !window.confirm(
                    `Deactivate ${u.name}? They will be signed out and cannot log in until you reactivate them.`,
                  )
                ) {
                  return
                }
                setActionError('')
                setActive.mutate({ id: u.id, isActive: !u.isActive }, { onError: onFail })
              }}
            />
          </>
        )}
      </main>

      {creating && <UserFormDialog onClose={() => setCreating(false)} />}
    </div>
  )
}
