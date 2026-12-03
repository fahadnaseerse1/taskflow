import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { tasksKey } from './useTasks'
import type { Task, TaskPriority } from '../types'

export interface CreateTaskInput {
  title: string
  description?: string
  priority?: TaskPriority
  dueDate?: string
  assignedToId?: string
}

export function useCreateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      const { data } = await api.post<Task>('/tasks', input)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tasksKey })
    },
  })
}