import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { AccessRole } from './role.entity';
import {
  ALL_PERMISSION_KEYS,
  DEFAULT_ROLES,
  SUPER_ADMIN_ROLE_NAME,
} from './permissions';

// Runs on every start. The three system roles are always ensured. The other
// starter roles are created only on an empty database, so a role that a
// Super Admin deleted or renamed does not come back.
@Injectable()
export class RolesBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(RolesBootstrapService.name);

  constructor(
    @InjectRepository(AccessRole) private readonly roles: Repository<AccessRole>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.ensureDefaultRoles();
    await this.linkExistingUsers();
  }

  private async ensureDefaultRoles(): Promise<void> {
    const total = await this.roles.count();

    for (const def of DEFAULT_ROLES) {
      const existing = await this.roles.findOne({ where: { name: def.name } });

      if (!existing) {
        if (def.isSystem || total === 0) {
          await this.roles.save(
            this.roles.create({
              name: def.name,
              description: def.description,
              isSystem: def.isSystem,
              permissions: def.permissions,
            }),
          );
          this.logger.log(`Created role "${def.name}"`);
        }
        continue;
      }

      // The Super Admin role always holds every right, including new ones
      if (def.name === SUPER_ADMIN_ROLE_NAME) {
        const missing = ALL_PERMISSION_KEYS.filter(
          (key) => !existing.permissions.includes(key),
        );
        if (missing.length > 0) {
          existing.permissions = ALL_PERMISSION_KEYS;
          await this.roles.save(existing);
          this.logger.log('Updated the Super Admin role with new rights');
        }
      }
    }
  }

  private async linkExistingUsers(): Promise<void> {
    for (const def of DEFAULT_ROLES) {
      if (!def.legacy) continue;

      const role = await this.roles.findOne({ where: { name: def.name } });
      if (!role) continue;

      await this.users.query(
        'UPDATE users SET "roleId" = $1 WHERE role = $2 AND "roleId" IS NULL',
        [role.id, def.legacy],
      );
    }
  }
}
