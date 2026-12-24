import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import CommentsSection from '../components/CommentsSection'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/useAuth'
import { useAssignableUsers } from '../hooks/useAssignableUsers'
import { useAssignTaskTo, useTask, useUpdateTask } from '../hooks/useTask'
import { getErrorMessage } from '../lib/errors'
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  STATUS_CLASS,
  STATUS_LABEL,
  formatDue,
} from '../lib/taskLabels'
import type { Task, TaskPriority, TaskStatus } from '../types'

const PILL = 'inline-block w-fit rounded-full px-2.5 py-1 text-xs font-semibold'
const FIELD =
  'min-h-11 w-full rounded-lg border border-line bg-page px-2 text-sm text-ink focus:outline-2 focus:outline-acc disabled:opacity-60'
const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE']
const PRIORITIES: TaskPriority[] = ['HIGH', 'MEDIUM', 'LOW']
const when = (iso: string) => new Date(iso).toLocaleString()

function Details({
  task,
  canEdit,
  canAssign,
}: {
  task: Task
  canEdit: boolean
  canAssign: boolean
}) {
  const update = useUpdateTask(task.id)
  const assign = useAssignTaskTo(task.id)
  const { data: users } = useAssignableUsers()
  const [error, setError] = useState('')
  const busy = update.isPending || assign.isPending

  const onError = (err: unknown) => setError(getErrorMessage(err))

  const change = (changes: Parameters<typeof update.mutate>[0]) => {
    setError('')
    update.mutate(changes, { onError })
  }

  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-1 gap-4 rounded-xl border border-line p-5 sm:grid-cols-2">
        <div>
          <dt className="mb-1 text-sm text-muted">Status</dt>
          <dd>
            {canEdit ? (
              <select
                aria-label="Status"
                value={task.status}
                disabled={busy}
                onChange={(e) => change({ status: e.target.value as TaskStatus })}
                className={FIELD}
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
          </dd>
        </div>

        <div>
          <dt className="mb-1 text-sm text-muted">Priority</dt>
          <dd>
            {canEdit ? (
              <select
                aria-label="Priority"
                value={task.priority}
                disabled={busy}
                onChange={(e) => change({ priority: e.target.value as TaskPriority })}
                className={FIELD}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABEL[p]}
                  </option>
                ))}
              </select>
            ) : (
              <span className={`${PILL} ${PRIORITY_CLASS[task.priority]}`}>
                {PRIORITY_LABEL[task.priority]}
              </span>
            )}
          </dd>
        </div>

        <div>
          <dt className="mb-1 text-sm text-muted">Assigned to</dt>
          <dd>
            {canAssign ? (
              <select
                aria-label="Assigned to"
                value={task.assignedToId ?? ''}
                disabled={busy}
                onChange={(e) => {
                  setError('')
                  assign.mutate(e.target.value, { onError })
                }}
                className={FIELD}
              >
                <option value="" disabled>
                  Unassigned
                </option>
                {(users ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-medium">{task.assignedTo?.name ?? 'Unassigned'}</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="mb-1 text-sm text-muted">Due date</dt>
          <dd>
            {canEdit ? (
              <input
                type="date"
                aria-label="Due date"
                key={task.updatedAt}
                defaultValue={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                disabled={busy}
                onChange={(e) => {
                  // Typing the year digit by digit makes years like 0002: skip those
                  const value = e.target.value
                  if (value && value.slice(0, 4) >= '2000') change({ dueDate: value })
                }}
                className={FIELD}
              />
            ) : (
              <span className="font-medium">{formatDue(task.dueDate)}</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="mb-1 text-sm text-muted">Created by</dt>
          <dd className="font-medium">{task.createdBy?.name ?? 'Unknown'}</dd>
        </div>
        <div>
          <dt className="mb-1 text-sm text-muted">Created on</dt>
          <dd className="font-medium">{when(task.createdAt)}</dd>
        </div>
        <div>
          <dt className="mb-1 text-sm text-muted">Last updated</dt>
          <dd className="font-medium">{when(task.updatedAt)}</dd>
        </div>
      </dl>

      {error && (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  )
}

function Description({ task, canEdit }: { task: Task; canEdit: boolean }) {
  const update = useUpdateTask(task.id)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const start = () => {
    setText(task.description ?? '')
    setError('')
    setEditing(true)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    update.mutate(
      { description: text.trim() },
      {
        onSuccess: () => setEditing(false),
        onError: (err) => setError(getErrorMessage(err)),
      },
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Description</h2>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={start}
            className="min-h-11 rounded-lg border border-line px-4 py-2 text-sm font-semibold"
          >
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} className="flex flex-col gap-3">
          <label htmlFor="task-description-edit" className="sr-only">
            Description
          </label>
          <textarea
            id="task-description-edit"
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-lg border border-line bg-page px-3 py-2 text-ink focus:outline-2 focus:outline-acc"
          />
          {error && (
            <p role="alert" className="text-sm font-medium">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-11 rounded-lg border border-line px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={update.isPending}
              className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink disabled:opacity-60"
            >
              {update.isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      ) : task.description ? (
        <p className="whitespace-pre-wrap">{task.description}</p>
      ) : (
        <p className="text-muted">No description yet.</p>
      )}
    </section>
  )
}

export default function TaskDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data: task, isPending, isError, error } = useTask(id)

  const can = (key: string) => user?.permissions?.includes(key) ?? false
  const isOwn =
    !!task && !!user && (task.createdById === user.id || task.assignedToId === user.id)
  const canEdit = isOwn || can('tasks:update-any')
  const canAssign = isOwn || can('tasks:assign-any')

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <Link to="/" className="w-fit text-sm font-medium text-acc">
          ← Back to dashboard
        </Link>

        {isPending && <p className="text-muted">Loading task…</p>}

        {isError && <p role="alert">{getErrorMessage(error)}</p>}

        {task && (
          <>
            <h1 className="text-3xl font-bold">{task.title}</h1>
            <Details task={task} canEdit={canEdit} canAssign={canAssign} />
            <Description key={task.updatedAt} task={task} canEdit={canEdit} />
            <CommentsSection taskId={task.id} />
          </>
        )}
      </main>
    </div>
  )
}