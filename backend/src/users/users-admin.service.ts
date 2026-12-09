import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { EventsService } from '../events/events.service';
import { EventType } from '../events/event-log.schema';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { Role, User } from './user.entity';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { EditUserDto } from './dto/edit-user.dto';

export interface AdminActor {
  id: string;
  email?: string;
}

@Injectable()
export class UsersAdminService {
  constructor(
    private readonly users: UsersService,
    private readonly events: EventsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async create(dto: CreateUserDto, actor: AdminActor): Promise<User> {
    if (await this.users.findByEmail(dto.email)) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      role: dto.role ?? Role.USER,
    });

    await this.events.log({
      type: EventType.USER_CREATED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { userId: user.id, email: user.email, role: user.role },
    });
    return user;
  }

  async edit(id: string, dto: EditUserDto, actor: AdminActor): Promise<User> {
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

  async changeRole(id: string, role: Role, actor: AdminActor): Promise<User> {
    if (id === actor.id) {
      throw new ForbiddenException('You cannot change your own role');
    }
    const user = await this.users.findById(id);
    if (user.role === role) return user;

    if (
      user.role === Role.SUPER_ADMIN &&
      user.isActive &&
      (await this.users.countActiveSuperAdmins()) <= 1
    ) {
      throw new ConflictException('The last active super admin cannot be demoted');
    }

    const previous = user.role;
    const updated = await this.users.update(id, { role });
    await this.events.log({
      type: EventType.USER_ROLE_CHANGED,
      actorId: actor.id,
      actorName: actor.email,
      payload: { userId: id, email: user.email, from: previous, to: role },
    });
    this.realtime.syncRole(id, role);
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