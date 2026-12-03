import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import StatCard from '../components/StatCard'
import TaskFormDialog from '../components/TaskFormDialog'
import TaskTable from '../components/TaskTable'
import { useTasks } from '../hooks/useTasks'
import { getErrorMessage } from '../lib/errors'

export default function DashboardPage() {
  const { data: tasks, isPending, isError, error, refetch } = useTasks()
  const [creating, setCreating] = useState(false)

  const count = (status: string) =>
    tasks?.filter((t) => t.status === status).length ?? 0

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <button
            onClick={() => setCreating(true)}
            className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink"
          >
            + New task
          </button>
        </div>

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

        {tasks && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="To do" value={count('TODO')} />
              <StatCard label="In progress" value={count('IN_PROGRESS')} />
              <StatCard label="Done" value={count('DONE')} />
            </div>
            <TaskTable tasks={tasks} />
          </>
        )}
      </main>

      {creating && <TaskFormDialog onClose={() => setCreating(false)} />}
    </div>
  )
}