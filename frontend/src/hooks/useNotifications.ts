import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { api, TOKEN_KEY } from '../lib/api'
import type { AppNotification } from '../types'

const SOCKET_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
export const notificationsKey = ['notifications'] as const

export function useNotifications(enabled: boolean) {
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: notificationsKey,
    enabled,
    queryFn: async () => {
      const { data } = await api.get<AppNotification[]>('/notifications')
      return data
    },
  })

  useEffect(() => {
    if (!enabled) return

    let token: string | null = null
    try {
      token = localStorage.getItem(TOKEN_KEY)
    } catch {
      token = null
    }
    if (!token) return

    const socket = io(SOCKET_URL, { auth: { token } })

    socket.on('connect', () => {
      queryClient.invalidateQueries({ queryKey: notificationsKey })
    })

    socket.on('notification:new', (item: AppNotification) => {
      queryClient.setQueryData<AppNotification[]>(notificationsKey, (old) => {
        const list = old ?? []
        return list.some((n) => n.id === item.id) ? list : [item, ...list]
      })

      if (
        document.hidden &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification('TaskFlow', { body: item.message })
      }
    })

    return () => {
      socket.disconnect()
    }
  }, [enabled, queryClient])

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: notificationsKey })

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/notifications/${id}/read`)
    },
    onSuccess: refresh,
  })

  const markAllRead = useMutation({
    mutationFn: async () => {
      await api.patch('/notifications/read-all')
    },
    onSuccess: refresh,
  })

  const items = data ?? []

  // Asks the browser once. Pop-ups only show while TaskFlow is open in a tab.
  const allowBrowserAlerts = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission()
    }
  }

  return {
    items,
    unread: items.filter((n) => !n.isRead).length,
    markRead: (id: string) => markRead.mutate(id),
    markAllRead: () => markAllRead.mutate(),
    allowBrowserAlerts,
  }
}