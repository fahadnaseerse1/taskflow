import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { tasksKey } from './useTasks'
import { notificationsKey } from './useNotifications'
import type { Task, TaskPriority, TaskStatus } from '../types'

export function useTask(id: string | undefined) {
  return useQuery({
    queryKey: [...tasksKey, 'detail', id],
    enabled: !!id,
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<Task>(`/tasks/${id}`)
      return data
    },
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: tasksKey })
    queryClient.invalidateQueries({ queryKey: notificationsKey })
  }
}

export interface TaskChanges {
  title?: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  dueDate?: string
}

export function useUpdateTask(id: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (changes: TaskChanges) => {
      const { data } = await api.patch<Task>(`/tasks/${id}`, changes)
      return data
    },
    onSuccess: refresh,
  })
}

export function useAssignTaskTo(id: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.patch<Task>(`/tasks/${id}/assign`, { userId })
      return data
    },
    onSuccess: refresh,
  })
}