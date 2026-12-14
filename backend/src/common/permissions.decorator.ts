import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'required-permissions';

// The user needs every right listed here
export const RequirePermissions = (...keys: string[]) =>
  SetMetadata(PERMISSIONS_KEY, keys);
