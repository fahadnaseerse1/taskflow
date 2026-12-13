import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import { useActivity } from '../hooks/useActivity'
import {
  EVENT_LABEL,
  EVENT_TYPES,
  describeEvent,
  eventClass,
  formatTime,
} from '../lib/activityLabels'
import { getErrorMessage } from '../lib/errors'

const COLS = 'md:grid-cols-[1.3fr_1.3fr_1.7fr_2.7fr]'
const PILL = 'inline-block w-fit rounded-full px-2.5 py-1 text-xs font-semibold'
const FIELD =
  'min-h-11 rounded-lg border border-line bg-page px-3 text-ink focus:outline-2 focus:outline-acc'

export default function ActivityPage() {
  const [type, setType] = useState('')
  const [limit, setLimit] = useState(50)
  const { data, isPending, isError, error, refetch, isFetching } = useActivity(
    type,
    limit,
  )

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">Activity log</h1>
            <p className="text-muted">Who did what, newest first.</p>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="min-h-11 rounded-lg bg-acc px-4 py-2 font-semibold text-acc-ink disabled:opacity-60"
          >
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="event-type" className="sr-only">
              Filter by event
            </label>
            <select
              id="event-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={FIELD}
            >
              <option value="">All events</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EVENT_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event-limit" className="sr-only">
              How many events
            </label>
            <select
              id="event-limit"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className={FIELD}
            >
              <option value={50}>Last 50</option>
              <option value={100}>Last 100</option>
              <option value={200}>Last 200</option>
            </select>
          </div>
        </div>

        {isPending && <p className="text-muted">Loading activity…</p>}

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

        {data && data.length === 0 && (
          <p className="rounded-xl border border-line p-6 text-muted">
            No events match this filter.
          </p>
        )}

        {data && data.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-line">
            <div
              aria-hidden="true"
              className={`hidden gap-3 border-b border-line bg-side px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted md:grid ${COLS}`}
            >
              <span>When</span>
              <span>Event</span>
              <span>By</span>
              <span>Details</span>
            </div>

            <ul className="divide-y divide-line">
              {data.map((event) => (
                <li
                  key={event.id}
                  className={`grid grid-cols-1 items-center gap-2 px-4 py-3.5 text-sm md:gap-3 ${COLS}`}
                >
                  <span className="text-muted">{formatTime(event.timestamp)}</span>
                  <span className={`${PILL} ${eventClass(event.type)}`}>
                    {EVENT_LABEL[event.type] ?? event.type}
                  </span>
                  <span className="truncate font-medium">
                    {event.actorName ?? 'Unknown'}
                  </span>
                  <span className="break-words text-muted">
                    {describeEvent(event)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}