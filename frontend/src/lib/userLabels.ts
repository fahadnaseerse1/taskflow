import type { Role } from '../types'

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  USER: 'User',
}

export const ROLE_CLASS: Record<Role, string> = {
  SUPER_ADMIN: 'bg-[#DDD6FE] text-[#4C1D95]',
  ADMIN: 'bg-[#BFDBFE] text-[#1E3A8A]',
  USER: 'bg-[#E2E8F0] text-[#1E293B]',
}

export const ACTIVE_CLASS = 'bg-[#BBF7D0] text-[#14532D]'
export const INACTIVE_CLASS = 'bg-[#FECACA] text-[#7F1D1D]'

export const ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'USER']

export function formatJoined(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}