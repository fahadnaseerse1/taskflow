import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { EventsService } from '../events/events.service';
import { EventType } from '../events/event-log.schema';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { legacyRoleFor } from '../roles/legacy-role';
import { AccessRole } from '../roles/role.entity';
import { Role, User } from './user.entity';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { EditUserDto } from './dto/edit-user.dto';
import { ChangeRoleDto } from './dto/change-role.dto';

export interface AdminActor {
  id: string;
  email?: string;
  role?: string;
  permissions?: string[];
}

@Injectable()
export class UsersAdminService {
  constructor(
    private readonly users: UsersService,
    private readonly events: EventsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  // Only a Super Admin may hand out a role bigger than their own
  private assertCanAssign(actor: AdminActor, role: AccessRole): void {
    if (actor.role === Role.SUPER_ADMIN) return;
    const held = actor.permissions ?? [];
    if (
      legacyRoleFor(role.name) === Role.SUPER_ADMIN ||
      role.permissions.some((key) => !held.includes(key))
    ) {
      throw new ForbiddenException(
        'You cannot give a role with rights you do not have',
      );
    }
  }

  // Only a Super Admin may change someone bigger than themselves
  private async assertCanManage(actor: AdminActor, id: string): Promise<void> {
    if (actor.role === Role.SUPER_ADMIN) return;
    const user = await this.users.findByIdWithRole(id);
    const held = actor.permissions ?? [];
    if (
      user.role === Role.SUPER_ADMIN ||
      user.accessRole?.permissions.some((key) => !held.includes(key))
    ) {
      throw new ForbiddenException(
        'You cannot change a user who has rights you do not have',
      );
    }
  }

  async create(dto: CreateUserDto, actor: AdminActor): Promise<User> {
    if (await this.users.findByEmail(dto.email)) {
      throw new ConflictException('Email already registered');
    }
    const roleId =
      dto.roleId ?? (await this.users.roleIdFor(dto.role ?? Role.USER));
    if (!roleId) throw new BadRequestException('That role does not exist');
    this.assertCanAssign(actor, await this.users.findRoleById(roleId));

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      roleId,
    });

    await this.events.log({
      type: EventType.USER_CREATED,
      actorId: actor.id,
      actorName: actor.email,
      payload: {
        userId: user.id,
        email: user.email,
        role: user.role,
        roleId: user.roleId,
      },
    });
    return user;
  }

  async edit(id: string, dto: EditUserDto, actor: AdminActor): Promise<User> {
    await this.assertCanManage(actor, id);
    const user = await this.users.findById(id);
    const changes: Partial<User> = {};

    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.email !== undefined && dto.email !== user.email) {
      if (await this.users.findByEmail(dto.email)) {
        throw new ConflictException('Email already registered');
      }
      changes.email = dto.email;
    }
    if (Object.keys(changes).length === 0) return user;

    const updated = await this.users.update(id, changes);
    await this.events.log({
      type: EventType.USER_UPDATED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { userId: id, changed: Object.keys(changes) },
    });
    return updated;
  }

  async changeRole(
    id: string,
    dto: ChangeRoleDto,
    actor: AdminActor,
  ): Promise<User> {
    if (!dto.roleId && !dto.role) {
      throw new BadRequestException('Send a roleId');
    }
    if (id === actor.id) {
      throw new ForbiddenException('You cannot change your own role');
    }
    await this.assertCanManage(actor, id);

    const user = await this.users.findByIdWithRole(id);
    const targetId =
      dto.roleId ?? (await this.users.roleIdFor(dto.role as Role));
    if (!targetId) throw new BadRequestException('That role does not exist');

    const target = await this.users.findRoleById(targetId);
    if (user.roleId === target.id) return user;
    this.assertCanAssign(actor, target);

    if (
      user.role === Role.SUPER_ADMIN &&
      user.isActive &&
      legacyRoleFor(target.name) !== Role.SUPER_ADMIN &&
      (await this.users.countActiveSuperAdmins()) <= 1
    ) {
      throw new ConflictException('The last active super admin cannot be demoted');
    }

    const from = user.accessRole?.name ?? user.role;
    const updated = await this.users.setAccessRole(id, target.id);
    await this.events.log({
      type: EventType.USER_ROLE_CHANGED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { userId: id, email: user.email, from, to: target.name },
    });
    this.realtime.syncRole(id, updated.role);
    return updated;
  }

  async setActive(
    id: string,
    isActive: boolean,
    actor: AdminActor,
  ): Promise<User> {
    if (id === actor.id) {
      throw new ForbiddenException('You cannot change your own active status');
    }
    await this.assertCanManage(actor, id);
    const user = await this.users.findById(id);
    if (user.isActive === isActive) return user;

    if (
      !isActive &&
      user.role === Role.SUPER_ADMIN &&
      (await this.users.countActiveSuperAdmins()) <= 1
    ) {
      throw new ConflictException(
        'The last active super admin cannot be deactivated',
      );
    }

    const updated = await this.users.update(id, { isActive });
    await this.events.log({
      type: isActive ? EventType.USER_REACTIVATED : EventType.USER_DEACTIVATED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { userId: id, email: user.email },
    });
    if (!isActive) this.realtime.disconnectUser(id);
    return updated;
  }
}