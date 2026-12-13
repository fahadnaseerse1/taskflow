import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

export interface ActivityEvent {
  id: string
  type: string
  actorId: string
  actorName?: string
  taskId?: string
  payload: Record<string, unknown>
  timestamp: string
}

export function useActivity(type: string, limit: number) {
  return useQuery({
    queryKey: ['admin', 'activity', type, limit],
    queryFn: async () => {
      const { data } = await api.get<ActivityEvent[]>('/events', {
        params: { limit, ...(type ? { type } : {}) },
      })
      return data
    },
  })
}