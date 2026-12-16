import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Not, Repository } from 'typeorm';
import { EventsService } from '../events/events.service';
import { EventType } from '../events/event-log.schema';
import { User } from '../users/user.entity';
import { AccessRole } from './role.entity';
import { SUPER_ADMIN_ROLE_NAME } from './permissions';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

export interface RoleActor {
  id: string;
  email?: string;
  permissions: string[];
}

// Makes a name safe to use in a case-insensitive exact match
const exactName = (name: string) => name.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(AccessRole) private readonly roles: Repository<AccessRole>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly events: EventsService,
  ) {}

  private present(role: AccessRole, userCount: number) {
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      permissions: role.permissions,
      userCount,
    };
  }

  async list() {
    const all = await this.roles.find({ order: { name: 'ASC' } });
    const counts = await this.users
      .createQueryBuilder('u')
      .select('u.roleId', 'roleId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('u.roleId')
      .getRawMany<{ roleId: string | null; count: string }>();
    const byRole = new Map(counts.map((c) => [c.roleId, Number(c.count)]));
    return all.map((r) => this.present(r, byRole.get(r.id) ?? 0));
  }

  private async findOrFail(id: string): Promise<AccessRole> {
    const role = await this.roles.findOne({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  // You can only hand out rights you hold yourself
  private assertCanGrant(actor: RoleActor, keys: string[]): void {
    const missing = keys.filter((k) => !actor.permissions.includes(k));
    if (missing.length > 0) {
      throw new ForbiddenException(
        `You cannot grant rights you do not hold: ${missing.join(', ')}`,
      );
    }
  }

  // You cannot change a role that holds rights you do not have
  private assertCanTouch(actor: RoleActor, role: AccessRole): void {
    const lacking = role.permissions.filter((k) => !actor.permissions.includes(k));
    if (lacking.length > 0) {
      throw new ForbiddenException(
        'You cannot change a role that holds rights you do not have',
      );
    }
  }

  async create(dto: CreateRoleDto, actor: RoleActor) {
    const name = dto.name.trim();
    if (name.length < 2) throw new ConflictException('Name is too short');

    if (await this.roles.findOne({ where: { name: ILike(exactName(name)) } })) {
      throw new ConflictException('A role with this name already exists');
    }
    this.assertCanGrant(actor, dto.permissions);

    const saved = await this.roles.save(
      this.roles.create({
        name,
        description: dto.description?.trim() || null,
        isSystem: false,
        permissions: dto.permissions,
      }),
    );

    await this.events.log({
      type: EventType.ROLE_CREATED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { roleId: saved.id, name: saved.name, permissions: saved.permissions },
    });
    return this.present(saved, 0);
  }

  async update(id: string, dto: UpdateRoleDto, actor: RoleActor) {
    const role = await this.findOrFail(id);

    if (role.name === SUPER_ADMIN_ROLE_NAME) {
      throw new ForbiddenException('The Super Admin role cannot be changed');
    }
    this.assertCanTouch(actor, role);

    const before = [...role.permissions];

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (name !== role.name) {
        if (role.isSystem) {
          throw new ForbiddenException('System roles cannot be renamed');
        }
        const clash = await this.roles.findOne({
          where: { name: ILike(exactName(name)), id: Not(id) },
        });
        if (clash) {
          throw new ConflictException('A role with this name already exists');
        }
        role.name = name;
      }
    }
    if (dto.description !== undefined) {
      role.description = dto.description.trim() || null;
    }
    if (dto.permissions !== undefined) {
      this.assertCanGrant(actor, dto.permissions);
      role.permissions = dto.permissions;
    }

    const saved = await this.roles.save(role);
    const added = saved.permissions.filter((k) => !before.includes(k));
    const removed = before.filter((k) => !saved.permissions.includes(k));

    await this.events.log({
      type: EventType.ROLE_UPDATED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { roleId: saved.id, name: saved.name, added, removed },
    });

    const userCount = await this.users.count({ where: { roleId: saved.id } });
    return this.present(saved, userCount);
  }

  async remove(id: string, actor: RoleActor): Promise<{ deleted: boolean }> {
    const role = await this.findOrFail(id);

    if (role.isSystem) {
      throw new ForbiddenException('System roles cannot be deleted');
    }
    this.assertCanTouch(actor, role);

    const inUse = await this.users.count({ where: { roleId: id } });
    if (inUse > 0) {
      throw new ConflictException(
        `${inUse} user(s) still have this role. Move them to another role first.`,
      );
    }

    await this.roles.remove(role);
    await this.events.log({
      type: EventType.ROLE_DELETED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { name: role.name },
    });
    return { deleted: true };
  }
}
