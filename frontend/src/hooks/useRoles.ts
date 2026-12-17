import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { AccessRole, PermissionInfo } from '../types'

export const rolesKey = ['roles'] as const

export interface RoleInput {
  name: string
  description?: string
  permissions: string[]
}

export function useRoles() {
  return useQuery({
    queryKey: rolesKey,
    queryFn: async () => {
      const { data } = await api.get<AccessRole[]>('/roles')
      return data
    },
  })
}

export function usePermissionCatalog() {
  return useQuery({
    queryKey: ['roles', 'permissions'],
    queryFn: async () => {
      const { data } = await api.get<PermissionInfo[]>('/roles/permissions')
      return data
    },
    staleTime: 10 * 60_000,
  })
}

function useRefreshRoles() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: rolesKey })
    // The user list shows role names, so it must refresh as well
    queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
  }
}

export function useCreatePermission() {
  const refresh = useRefreshRoles()
  return useMutation({
    mutationFn: async (input: { module: string; label: string }) => {
      const { data } = await api.post<PermissionInfo>('/roles/permissions', input)
      return data
    },
    onSuccess: refresh,
  })
}

export function useCreateRole() {
  const refresh = useRefreshRoles()
  return useMutation({
    mutationFn: async (input: RoleInput) => {
      const { data } = await api.post<AccessRole>('/roles', input)
      return data
    },
    onSuccess: refresh,
  })
}

export function useUpdateRole() {
  const refresh = useRefreshRoles()
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string } & Partial<RoleInput>) => {
      const { data } = await api.patch<AccessRole>(`/roles/${id}`, patch)
      return data
    },
    onSuccess: refresh,
  })
}

export function useDeleteRole() {
  const refresh = useRefreshRoles()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/roles/${id}`)
    },
    onSuccess: refresh,
  })
}