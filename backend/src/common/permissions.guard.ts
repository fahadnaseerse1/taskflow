import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './permissions.decorator';

// Must run after JwtAuthGuard, which puts the user and their rights on
// the request.
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No rights listed on the route means any signed-in user may enter
    if (!required || required.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    const held: string[] = user?.permissions ?? [];
    return required.every((key) => held.includes(key));
  }
}
