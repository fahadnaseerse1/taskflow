import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Role, User } from '../types'

export const adminUsersKey = ['admin', 'users'] as const

export interface NewUserInput {
  name: string
  email: string
  password: string
  role: Role
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminUsersKey,
    queryFn: async () => {
      const { data } = await api.get<User[]>('/users')
      return data
    },
  })
}

function useRefreshUsers() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: adminUsersKey })
    // The assign dropdown on the dashboard lists active users too
    queryClient.invalidateQueries({ queryKey: ['users', 'assignable'] })
  }
}

export function useCreateUser() {
  const refresh = useRefreshUsers()
  return useMutation({
    mutationFn: async (input: NewUserInput) => {
      const { data } = await api.post<User>('/admin/users', input)
      return data
    },
    onSuccess: refresh,
  })
}

export function useChangeRole() {
  const refresh = useRefreshUsers()
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: Role }) => {
      const { data } = await api.patch<User>(`/admin/users/${id}/role`, { role })
      return data
    },
    onSuccess: refresh,
  })
}

export function useSetActive() {
  const refresh = useRefreshUsers()
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { data } = await api.patch<User>(`/admin/users/${id}/active`, { isActive })
      return data
    },
    onSuccess: refresh,
  })
}