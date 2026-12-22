import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useNotifications } from '../hooks/useNotifications'
import type { AppNotification } from '../types'

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { items, unread, markRead, markAllRead, allowBrowserAlerts } =
    useNotifications(!!user)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = () => {
    if (!open) allowBrowserAlerts()
    setOpen(!open)
  }

  const openItem = (item: AppNotification) => {
    if (!item.isRead) markRead(item.id)
    setOpen(false)
    if (item.taskId) navigate(`/?task=${item.taskId}`)
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        className="relative flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 max-w-[85vw] rounded-xl border border-line bg-page text-ink shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-semibold">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unread === 0}
              className="text-sm font-medium text-acc disabled:opacity-50"
            >
              Mark all as read
            </button>
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">No notifications yet.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    onClick={() => openItem(item)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-side"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 flex-none rounded-full ${
                        item.isRead ? 'bg-transparent' : 'bg-acc'
                      }`}
                    />
                    <span className="min-w-0">
                      <span
                        className={`block text-sm ${
                          item.isRead ? 'text-muted' : 'font-semibold'
                        }`}
                      >
                        {item.message}
                      </span>
                      <span className="block text-xs text-muted">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}