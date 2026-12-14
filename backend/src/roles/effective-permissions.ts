import { Role, User } from '../users/user.entity';
import { ALL_PERMISSION_KEYS, SUPER_ADMIN_ROLE_NAME } from './permissions';

// The rights a user really has. A Super Admin always holds every right,
// so a right added later works for them without any database change.
export function effectivePermissions(
  user: Pick<User, 'role' | 'accessRole'>,
): string[] {
  if (
    user.role === Role.SUPER_ADMIN ||
    user.accessRole?.name === SUPER_ADMIN_ROLE_NAME
  ) {
    return [...ALL_PERMISSION_KEYS];
  }
  return [...(user.accessRole?.permissions ?? [])];
}
