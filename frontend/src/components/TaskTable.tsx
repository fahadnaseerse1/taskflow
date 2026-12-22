import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { AssignableUser } from '../hooks/useAssignableUsers'
import type { Task, TaskStatus, User } from '../types'
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  STATUS_CLASS,
  STATUS_LABEL,
  formatDue,
  initials,
} from '../lib/taskLabels'

interface Props {
  tasks: Task[]
  currentUser: User
  users: AssignableUser[]
  busy: boolean
  onChangeStatus: (task: Task, status: TaskStatus) => void
  onAssign: (task: Task, userId: string) => void
  onDelete: (task: Task) => void
}

const COLS = 'md:grid-cols-[2.2fr_1.2fr_1fr_1.7fr_0.9fr_0.8fr]'
const PILL = 'inline-block w-fit rounded-full px-2.5 py-1 text-xs font-semibold'
const SELECT =
  'min-h-11 w-full rounded-lg border border-line bg-page px-2 text-sm text-ink focus:outline-2 focus:outline-acc disabled:opacity-60'
const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE']

export default function TaskTable({
  tasks,
  currentUser,
  users,
  busy,
  onChangeStatus,
  onAssign,
  onDelete,
}: Props) {
  const [params] = useSearchParams()
  const focusId = params.get('task')

  // Opened from a notification: bring that task into view
  useEffect(() => {
    if (!focusId) return
    document
      .getElementById(`task-${focusId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [focusId, tasks.length])

  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-line p-6 text-muted">
        No tasks yet.
      </p>
    )
  }

  const can = (key: string) => currentUser.permissions?.includes(key) ?? false

  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div
        aria-hidden="true"
        className={`hidden gap-3 border-b border-line bg-side px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted md:grid ${COLS}`}
      >
        <span>Task</span>
        <span>Status</span>
        <span>Priority</span>
        <span>Assignee</span>
        <span>Due</span>
        <span />
      </div>

      <ul className="divide-y divide-line">
        {tasks.map((task) => {
          const isCreator = task.createdById === currentUser.id
          const isOwn = isCreator || task.assignedToId === currentUser.id
          const canEdit = isOwn || can('tasks:update-any')
          const canAssign = isOwn || can('tasks:assign-any')
          const canDelete = isCreator || can('tasks:delete-any')
          const focused = task.id === focusId

          return (
            <li
              key={task.id}
              id={`task-${task.id}`}
              className={`grid grid-cols-2 items-center gap-3 px-4 py-3.5 text-sm ${COLS} ${
                focused ? 'bg-side outline-2 -outline-offset-2 outline-acc' : ''
              }`}
            >
              <span className="col-span-2 font-semibold md:col-span-1">{task.title}</span>

              {canEdit ? (
                <select
                  aria-label={`Status of ${task.title}`}
                  value={task.status}
                  disabled={busy}
                  onChange={(e) => onChangeStatus(task, e.target.value as TaskStatus)}
                  className={SELECT}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              ) : (
                <span className={`${PILL} ${STATUS_CLASS[task.status]}`}>
                  {STATUS_LABEL[task.status]}
                </span>
              )}

              <span className={`${PILL} ${PRIORITY_CLASS[task.priority]}`}>
                {PRIORITY_LABEL[task.priority]}
              </span>

              {canAssign ? (
                <select
                  aria-label={`Assignee of ${task.title}`}
                  value={task.assignedToId ?? ''}
                  disabled={busy}
                  onChange={(e) => onAssign(task, e.target.value)}
                  className={SELECT}
                >
                  <option value="" disabled>
                    Unassigned
                  </option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              ) : task.assignedTo ? (
                <span className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-chip text-[11px] font-semibold text-chip-ink">
                    {initials(task.assignedTo.name)}
                  </span>
                  <span className="truncate">{task.assignedTo.name}</span>
                </span>
              ) : (
                <span className="text-muted">Unassigned</span>
              )}

              <span className="text-muted">{formatDue(task.dueDate)}</span>

              {canDelete ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDelete(task)}
                  aria-label={`Delete ${task.title}`}
                  className="min-h-11 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink disabled:opacity-60"
                >
                  Delete
                </button>
              ) : (
                <span />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}