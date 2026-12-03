import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAssignableUsers } from '../hooks/useAssignableUsers'
import { useCreateTask, type CreateTaskInput } from '../hooks/useCreateTask'
import { getErrorMessage } from '../lib/errors'
import type { TaskPriority } from '../types'

const fieldClass =
  'min-h-11 w-full rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc'

export default function TaskFormDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { data: users } = useAssignableUsers()
  const createTask = useCreateTask()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [dueDate, setDueDate] = useState('')
  const [assignedToId, setAssignedToId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')

    const input: CreateTaskInput = { title: title.trim(), priority }
    if (description.trim()) input.description = description.trim()
    if (dueDate) input.dueDate = dueDate
    if (assignedToId) input.assignedToId = assignedToId

    createTask.mutate(input, {
      onSuccess: onClose,
      onError: (err) => setError(getErrorMessage(err)),
    })
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="new-task-title"
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-xl border border-line bg-page p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id="new-task-title" className="mb-4 text-xl font-bold">
        New task
      </h2>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="task-title" className="text-sm font-medium">Title</label>
          <input
            id="task-title"
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="task-description" className="text-sm font-medium">Description</label>
          <textarea
            id="task-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`${fieldClass} py-2`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="task-priority" className="text-sm font-medium">Priority</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className={fieldClass}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="task-due" className="text-sm font-medium">Due date</label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="task-assignee" className="text-sm font-medium">Assign to</label>
          <select
            id="task-assignee"
            value={assignedToId}
            onChange={(e) => setAssignedToId(e.target.value)}
            className={fieldClass}
          >
            <option value="">Unassigned</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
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
            disabled={createTask.isPending}
            className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink disabled:opacity-60"
          >
            {createTask.isPending ? 'Creating…' : 'Create task'}
          </button>
        </div>
      </form>
    </dialog>
  )
}