import type { AccessRole, User } from '../types'
import { initials } from '../lib/taskLabels'
import {
  ACTIVE_CLASS,
  INACTIVE_CLASS,
  ROLE_CLASS,
  ROLE_LABEL,
  formatJoined,
} from '../lib/userLabels'

interface Props {
  users: User[]
  roles: AccessRole[]
  currentUserId: string
  busy: boolean
  onChangeRole: (user: User, roleId: string) => void
  onToggleActive: (user: User) => void
}

const COLS = 'md:grid-cols-[2.4fr_1.4fr_1fr_1fr_1.1fr]'
const PILL = 'inline-block w-fit rounded-full px-2.5 py-1 text-xs font-semibold'
const SELECT =
  'min-h-11 w-full rounded-lg border border-line bg-page px-2 text-sm text-ink focus:outline-2 focus:outline-acc disabled:opacity-60'

export default function UsersTable({
  users,
  roles,
  currentUserId,
  busy,
  onChangeRole,
  onToggleActive,
}: Props) {
  if (users.length === 0) {
    return (
      <p className="rounded-xl border border-line p-6 text-muted">
        No users match your search.
      </p>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div
        aria-hidden="true"
        className={`hidden gap-3 border-b border-line bg-side px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted md:grid ${COLS}`}
      >
        <span>User</span>
        <span>Role</span>
        <span>Status</span>
        <span>Joined</span>
        <span />
      </div>

      <ul className="divide-y divide-line">
        {users.map((u) => {
          const isSelf = u.id === currentUserId
          const roleName = u.accessRole?.name ?? ROLE_LABEL[u.role]

          return (
            <li
              key={u.id}
              className={`grid grid-cols-2 items-center gap-3 px-4 py-3.5 text-sm ${COLS} ${
                u.isActive ? '' : 'opacity-75'
              }`}
            >
              <span className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-full bg-chip text-xs font-semibold text-chip-ink">
                  {initials(u.name)}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{u.name}</span>
                    {isSelf && (
                      <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted">
                        You
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-muted">{u.email}</span>
                </span>
              </span>

              <span className="flex flex-col gap-1">
                <select
                  aria-label={`Role of ${u.name}`}
                  value={u.roleId ?? ''}
                  disabled={busy || isSelf || roles.length === 0}
                  title={isSelf ? 'You cannot change your own role' : undefined}
                  onChange={(e) => onChangeRole(u, e.target.value)}
                  className={SELECT}
                >
                  {!u.roleId && <option value="">{roleName}</option>}
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <span className={`${PILL} ${ROLE_CLASS[u.role]} md:hidden`}>
                  {roleName}
                </span>
              </span>

              <span className={`${PILL} ${u.isActive ? ACTIVE_CLASS : INACTIVE_CLASS}`}>
                {u.isActive ? 'Active' : 'Inactive'}
              </span>

              <span className="text-muted">{formatJoined(u.createdAt)}</span>

              <button
                type="button"
                disabled={busy || isSelf}
                title={isSelf ? 'You cannot deactivate yourself' : undefined}
                onClick={() => onToggleActive(u)}
                aria-label={`${u.isActive ? 'Deactivate' : 'Reactivate'} ${u.name}`}
                className="col-span-2 min-h-11 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink disabled:opacity-60 md:col-span-1"
              >
                {u.isActive ? 'Deactivate' : 'Reactivate'}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
