import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

export interface AssignableUser {
  id: string
  name: string
  email: string
}

export function useAssignableUsers() {
  return useQuery({
    queryKey: ['users', 'assignable'],
    queryFn: async () => {
      const { data } = await api.get<AssignableUser[]>('/users/assignable')
      return data
    },
    staleTime: 5 * 60_000,
  })
}