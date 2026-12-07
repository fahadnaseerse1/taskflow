import type { Role } from '../types'

// Admins and Super Admins can manage every task.
export function hasAdminPower(role: Role | string | undefined): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN'
}