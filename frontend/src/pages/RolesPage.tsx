import { useState, type FormEvent } from 'react'
import Sidebar from '../components/Sidebar'
import {
  useCreatePermission,
  useCreateRole,
  useDeleteRole,
  usePermissionCatalog,
  useRoles,
  useUpdateRole,
} from '../hooks/useRoles'
import { getErrorMessage } from '../lib/errors'
import type { AccessRole } from '../types'

const field =
  'min-h-11 w-full rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc disabled:opacity-60'
const primary =
  'min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink disabled:opacity-60'
const secondary =
  'min-h-11 rounded-lg border border-line px-4 py-2 font-semibold disabled:opacity-60'

function RightForm({ onClose }: { onClose: () => void }) {
  const { data: catalog } = usePermissionCatalog()
  const create = useCreatePermission()
  const [module, setModule] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')

  const modules = [...new Set((catalog ?? []).map((p) => p.module))]

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    create.mutate(
      { module: module.trim(), label: label.trim() },
      {
        onSuccess: onClose,
        onError: (err) => setError(getErrorMessage(err)),
      },
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-xl border border-line p-5">
      <h2 className="text-xl font-bold">New access right</h2>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Group (pick one or type a new one)
        <input
          required
          minLength={2}
          maxLength={30}
          list="right-groups"
          value={module}
          onChange={(e) => setModule(e.target.value)}
          className={field}
        />
      </label>
      <datalist id="right-groups">
        {modules.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>

      <label className="flex flex-col gap-1 text-sm font-medium">
        What does this right allow?
        <input
          required
          minLength={3}
          maxLength={60}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className={field}
        />
      </label>

      {error && (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="submit" disabled={create.isPending} className={primary}>
          {create.isPending ? 'Saving…' : 'Save right'}
        </button>
      </div>
    </form>
  )
}

function RoleForm({ role, onClose }: { role: AccessRole | null; onClose: () => void }) {
  const { data: catalog, error: catalogError } = usePermissionCatalog()
  const create = useCreateRole()
  const update = useUpdateRole()
  const [name, setName] = useState(role?.name ?? '')
  const [description, setDescription] = useState(role?.description ?? '')
  const [selected, setSelected] = useState<string[]>(role?.permissions ?? [])
  const [error, setError] = useState('')

  const saving = create.isPending || update.isPending
  const modules = [...new Set((catalog ?? []).map((p) => p.module))]

  const toggle = (key: string) =>
    setSelected((current) =>
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key],
    )

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const input = { name: name.trim(), description: description.trim(), permissions: selected }
    const options = {
      onSuccess: onClose,
      onError: (err: unknown) => setError(getErrorMessage(err)),
    }
    if (role) update.mutate({ id: role.id, ...input }, options)
    else create.mutate(input, options)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-xl border border-line p-5">
      <h2 className="text-xl font-bold">{role ? `Edit ${role.name}` : 'New role'}</h2>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Name
        <input
          required
          minLength={2}
          maxLength={40}
          disabled={role?.isSystem}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Description
        <input
          maxLength={200}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={field}
        />
      </label>

      {catalogError && <p role="alert">{getErrorMessage(catalogError)}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((module) => (
          <fieldset key={module} className="rounded-lg border border-line p-3">
            <legend className="px-1 font-semibold">{module}</legend>
            {catalog
              ?.filter((p) => p.module === module)
              .map((p) => (
                <label key={p.key} className="flex min-h-9 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.includes(p.key)}
                    onChange={() => toggle(p.key)}
                  />
                  {p.label}
                </label>
              ))}
          </fieldset>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className={secondary}>
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primary}>
          {saving ? 'Saving…' : 'Save role'}
        </button>
      </div>
    </form>
  )
}

export default function RolesPage() {
  const { data: roles, isPending, error } = useRoles()
  const remove = useDeleteRole()
  // undefined = form closed, null = new role, a role = editing it
  const [editing, setEditing] = useState<AccessRole | null | undefined>(undefined)
  const [addingRight, setAddingRight] = useState(false)
  const [actionError, setActionError] = useState('')

  const onDelete = (role: AccessRole) => {
    if (!window.confirm(`Delete the role ${role.name}?`)) return
    setActionError('')
    remove.mutate(role.id, {
      onSuccess: () => setEditing(undefined),
      onError: (err) => setActionError(getErrorMessage(err)),
    })
  }

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Roles & access</h1>
          <div className="flex gap-2">
            <button onClick={() => setAddingRight(true)} className={secondary}>
              + New right
            </button>
            <button onClick={() => setEditing(null)} className={primary}>
              + New role
            </button>
          </div>
        </div>

        {actionError && <p role="alert" className="font-medium">{actionError}</p>}
        {isPending && <p className="text-muted">Loading roles…</p>}
        {error && <p role="alert">{getErrorMessage(error)}</p>}

        {addingRight && <RightForm onClose={() => setAddingRight(false)} />}

        {editing !== undefined && (
          <RoleForm
            key={editing?.id ?? 'new'}
            role={editing}
            onClose={() => setEditing(undefined)}
          />
        )}

        <ul className="flex flex-col gap-3">
          {roles?.map((role) => (
            <li
              key={role.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4"
            >
              <div>
                <p className="font-semibold">{role.name}</p>
                <p className="text-sm text-muted">{role.description}</p>
                <p className="text-sm text-muted">
                  {role.permissions.length} rights · {role.userCount} users
                </p>
              </div>
              <div className="flex gap-2">
                {role.name !== 'Super Admin' && (
                  <button onClick={() => setEditing(role)} className={secondary}>
                    Edit
                  </button>
                )}
                {!role.isSystem && (
                  <button
                    onClick={() => onDelete(role)}
                    disabled={remove.isPending}
                    className={secondary}
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}