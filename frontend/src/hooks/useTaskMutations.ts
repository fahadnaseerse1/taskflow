import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { tasksKey } from './useTasks'
import type { Task, TaskStatus } from '../types'

function useRefreshTasks() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: tasksKey })
}

export function useUpdateTaskStatus() {
  const refresh = useRefreshTasks()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
      const { data } = await api.patch<Task>(`/tasks/${id}`, { status })
      return data
    },
    onSuccess: refresh,
  })
}

export function useAssignTask() {
  const refresh = useRefreshTasks()
  return useMutation({
    mutationFn: async ({ id, userId }: { id: string; userId: string }) => {
      const { data } = await api.patch<Task>(`/tasks/${id}/assign`, { userId })
      return data
    },
    onSuccess: refresh,
  })
}

export function useDeleteTask() {
  const refresh = useRefreshTasks()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/tasks/${id}`)
    },
    onSuccess: refresh,
  })
}