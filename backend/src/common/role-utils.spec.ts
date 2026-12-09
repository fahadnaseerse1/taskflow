import { Role } from '../users/user.entity';
import { hasAdminPower } from './role-utils';

describe('hasAdminPower', () => {
  it('is true for admins and super admins', () => {
    expect(hasAdminPower(Role.ADMIN)).toBe(true);
    expect(hasAdminPower(Role.SUPER_ADMIN)).toBe(true);
  });

  it('is false for normal users and unknown roles', () => {
    expect(hasAdminPower(Role.USER)).toBe(false);
    expect(hasAdminPower('SOMETHING_ELSE')).toBe(false);
  });
});