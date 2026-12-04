import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { TOKEN_KEY } from '../lib/api'
import { tasksKey } from './useTasks'
import type { Task } from '../types'

const SOCKET_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export function useLiveTasks(enabled: boolean): boolean {
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)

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
      setConnected(true)
      // Catch up on anything missed while offline
      queryClient.invalidateQueries({ queryKey: tasksKey })
    })
    socket.on('disconnect', () => setConnected(false))

    socket.on('task:created', (task: Task) => {
      queryClient.setQueryData<Task[]>(tasksKey, (old) => {
        if (!old) return old
        if (old.some((t) => t.id === task.id)) return old
        return [task, ...old]
      })
    })

    socket.on('task:updated', (task: Task) => {
      queryClient.setQueryData<Task[]>(tasksKey, (old) =>
        old?.map((t) => (t.id === task.id ? task : t)),
      )
    })

    socket.on('task:deleted', ({ id }: { id: string }) => {
      queryClient.setQueryData<Task[]>(tasksKey, (old) =>
        old?.filter((t) => t.id !== id),
      )
    })

    return () => {
      socket.disconnect()
      setConnected(false)
    }
  }, [enabled, queryClient])

  return connected
}