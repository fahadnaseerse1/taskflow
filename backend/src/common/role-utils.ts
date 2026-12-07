import { Role } from '../users/user.entity';

// Admins and Super Admins can manage every task.
export function hasAdminPower(role: Role | string): boolean {
  return role === Role.ADMIN || role === Role.SUPER_ADMIN;
}