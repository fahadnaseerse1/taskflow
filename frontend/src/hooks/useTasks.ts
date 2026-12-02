import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Task } from '../types'

export const tasksKey = ['tasks'] as const

export function useTasks() {
  return useQuery({
    queryKey: tasksKey,
    queryFn: async () => {
      const { data } = await api.get<Task[]>('/tasks')
      return data
    },
  })
}