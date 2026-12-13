import { hasAdminPower } from './roles'

describe('hasAdminPower', () => {
  it('is true for admins and super admins', () => {
    expect(hasAdminPower('ADMIN')).toBe(true)
    expect(hasAdminPower('SUPER_ADMIN')).toBe(true)
  })
 
  it('is false for normal users and missing roles', () => {
    expect(hasAdminPower('USER')).toBe(false)
    expect(hasAdminPower(undefined)).toBe(false)
  })
})