import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/useAuth'
import { useTask, useUpdateTask } from '../hooks/useTask'
import { getErrorMessage } from '../lib/errors'
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  STATUS_CLASS,
  STATUS_LABEL,
  formatDue,
} from '../lib/taskLabels'
import type { Task } from '../types'

const PILL = 'inline-block w-fit rounded-full px-2.5 py-1 text-xs font-semibold'
const when = (iso: string) => new Date(iso).toLocaleString()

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

  const canEdit =
    !!task &&
    !!user &&
    (task.createdById === user.id ||
      task.assignedToId === user.id ||
      (user.permissions?.includes('tasks:update-any') ?? false))

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <Link to="/" className="w-fit text-sm font-medium text-acc">
          ← Back to dashboard
        </Link>

        {isPending && <p className="text-muted">Loading task…</p>}

        {isError && (
          <p role="alert">{getErrorMessage(error)}</p>
        )}

        {task && (
          <>
            <h1 className="text-3xl font-bold">{task.title}</h1>

            <dl className="grid grid-cols-1 gap-4 rounded-xl border border-line p-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted">Status</dt>
                <dd>
                  <span className={`${PILL} ${STATUS_CLASS[task.status]}`}>
                    {STATUS_LABEL[task.status]}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Priority</dt>
                <dd>
                  <span className={`${PILL} ${PRIORITY_CLASS[task.priority]}`}>
                    {PRIORITY_LABEL[task.priority]}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Assigned to</dt>
                <dd className="font-medium">{task.assignedTo?.name ?? 'Unassigned'}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Due date</dt>
                <dd className="font-medium">{formatDue(task.dueDate)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Created by</dt>
                <dd className="font-medium">{task.createdBy?.name ?? 'Unknown'}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Created on</dt>
                <dd className="font-medium">{when(task.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Last updated</dt>
                <dd className="font-medium">{when(task.updatedAt)}</dd>
              </div>
            </dl>

            <Description key={task.updatedAt} task={task} canEdit={canEdit} />
          </>
        )}
      </main>
    </div>
  )
}