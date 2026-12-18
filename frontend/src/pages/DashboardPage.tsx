import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import StatCard from '../components/StatCard'
import TaskFormDialog from '../components/TaskFormDialog'
import TaskTable from '../components/TaskTable'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'
import { useAssignableUsers } from '../hooks/useAssignableUsers'
import { useLiveTasks } from '../hooks/useLiveTasks'
import {
  useAssignTask,
  useDeleteTask,
  useUpdateTaskStatus,
} from '../hooks/useTaskMutations'
import { useTasks } from '../hooks/useTasks'
import { getErrorMessage } from '../lib/errors'

export default function DashboardPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const { data: tasks, isPending, isError, error, refetch } = useTasks()
  const { data: users } = useAssignableUsers()
  const updateStatus = useUpdateTaskStatus()
  const assignTask = useAssignTask()
  const deleteTask = useDeleteTask()
  const live = useLiveTasks(!!user, (task) =>
    notify(`You were assigned "${task.title}"`),
  )

  const [creating, setCreating] = useState(false)
  const [actionError, setActionError] = useState('')

  const busy =
    updateStatus.isPending || assignTask.isPending || deleteTask.isPending

  const canCreate = user?.permissions?.includes('tasks:create') ?? false

  const count = (status: string) =>
    tasks?.filter((t) => t.status === status).length ?? 0

  const onFail = (err: unknown) => setActionError(getErrorMessage(err))

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <span
              role="status"
              className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm text-muted"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${live ? 'bg-acc' : 'bg-line'}`}
              />
              {live ? 'Live' : 'Offline'}
            </span>
          </div>
          {canCreate && (
            <button
              onClick={() => setCreating(true)}
              className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink"
            >
              + New task
            </button>
          )}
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

        {isPending && <p className="text-muted">Loading tasks…</p>}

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

        {tasks && user && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="To do" value={count('TODO')} />
              <StatCard label="In progress" value={count('IN_PROGRESS')} />
              <StatCard label="Done" value={count('DONE')} />
            </div>
            <TaskTable
              tasks={tasks}
              currentUser={user}
              users={users ?? []}
              busy={busy}
              onChangeStatus={(task, status) => {
                setActionError('')
                updateStatus.mutate({ id: task.id, status }, { onError: onFail })
              }}
              onAssign={(task, userId) => {
                setActionError('')
                assignTask.mutate({ id: task.id, userId }, { onError: onFail })
              }}
              onDelete={(task) => {
                if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return
                setActionError('')
                deleteTask.mutate(task.id, { onError: onFail })
              }}
            />
          </>
        )}
      </main>

      {creating && canCreate && <TaskFormDialog onClose={() => setCreating(false)} />}
    </div>
  )
}