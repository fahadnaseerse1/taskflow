import type { Task } from '../types'
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  STATUS_CLASS,
  STATUS_LABEL,
  formatDue,
  initials,
} from '../lib/taskLabels'

const COLS = 'md:grid-cols-[2.4fr_1fr_1fr_1.4fr_1fr]'
const PILL = 'inline-block w-fit rounded-full px-2.5 py-1 text-xs font-semibold'

export default function TaskTable({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-line p-6 text-muted">
        No tasks yet.
      </p>
    )
  }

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
      </div>

      <ul className="divide-y divide-line">
        {tasks.map((task) => (
          <li
            key={task.id}
            className={`grid grid-cols-2 items-center gap-3 px-4 py-3.5 text-sm ${COLS}`}
          >
            <span className="col-span-2 font-semibold md:col-span-1">{task.title}</span>
            <span className={`${PILL} ${STATUS_CLASS[task.status]}`}>
              {STATUS_LABEL[task.status]}
            </span>
            <span className={`${PILL} ${PRIORITY_CLASS[task.priority]}`}>
              {PRIORITY_LABEL[task.priority]}
            </span>
            {task.assignedTo ? (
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
          </li>
        ))}
      </ul>
    </div>
  )
}
