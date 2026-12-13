import type { Role } from '../types'

export function hasAdminPower(role: Role | string | undefined): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN'
}

export function isSuperAdmin(role: Role | string | undefined): boolean {
  return role === 'SUPER_ADMIN'
}