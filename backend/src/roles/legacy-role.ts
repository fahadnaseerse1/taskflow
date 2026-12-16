import { Role } from '../users/user.entity';

export const LEGACY_ROLE_NAMES: Record<Role, string> = {
  [Role.SUPER_ADMIN]: 'Super Admin',
  [Role.ADMIN]: 'Admin',
  [Role.USER]: 'User',
};

// The older checks only know three roles. The two system roles keep their
// meaning, and every other role counts as a normal user for them until the
// checks move over to access rights.
export function legacyRoleFor(roleName: string): Role {
  if (roleName === LEGACY_ROLE_NAMES[Role.SUPER_ADMIN]) return Role.SUPER_ADMIN;
  if (roleName === LEGACY_ROLE_NAMES[Role.ADMIN]) return Role.ADMIN;
  return Role.USER;
}
