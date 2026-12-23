import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { tasksKey } from './useTasks'
import { notificationsKey } from './useNotifications'
import type { Task } from '../types'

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

export function useUpdateTask(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (changes: { title?: string; description?: string }) => {
      const { data } = await api.patch<Task>(`/tasks/${id}`, changes)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tasksKey })
      queryClient.invalidateQueries({ queryKey: notificationsKey })
    },
  })
}