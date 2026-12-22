import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { instanceToPlain } from 'class-transformer';
import { Server, Socket } from 'socket.io';
import { effectivePermissions } from '../roles/effective-permissions';
import { Task } from '../tasks/task.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

// People in this room receive changes to every task
export const ADMINS_ROOM = 'admins';
export const userRoom = (userId: string) => `user:${userId}`;

type MaybeId = string | null | undefined;

const seesAllTasks = (user: User) =>
  effectivePermissions(user).includes('tasks:view-all');

@WebSocketGateway({
  cors: { origin: ['http://localhost:5173'], credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token: unknown = client.handshake.auth?.token;
      if (typeof token !== 'string' || token.length === 0) {
        throw new Error('Missing token');
      }

      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
      });

      const user = await this.users.findByIdWithRole(payload.sub);
      if (!user.isActive) throw new Error('Inactive user');

      const rooms = [userRoom(user.id)];
      if (seesAllTasks(user)) rooms.push(ADMINS_ROOM);

      client.data.userId = user.id;
      await client.join(rooms);
      this.logger.log(`Client connected: user ${user.id}`);
    } catch {
      this.logger.warn('Rejected a socket connection with an invalid token');
      client.emit('auth:error', { message: 'Invalid or missing token' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    if (client.data.userId) {
      this.logger.log(`Client disconnected: user ${client.data.userId}`);
    }
  }

  private safe(task: unknown): unknown {
    return instanceToPlain(task);
  }

  private audience(userIds: MaybeId[]) {
    let target = this.server.to(ADMINS_ROOM);
    for (const id of new Set(userIds)) {
      if (id) target = target.to(userRoom(id));
    }
    return target;
  }

  // Called after someone's role changes
  syncRole(userId: string, _role?: string): void {
    void this.users.findByIdWithRole(userId).then((user) => {
      const sockets = this.server.in(userRoom(userId));
      if (seesAllTasks(user)) sockets.socketsJoin(ADMINS_ROOM);
      else sockets.socketsLeave(ADMINS_ROOM);
    });
  }

  disconnectUser(userId: string): void {
    this.server.in(userRoom(userId)).disconnectSockets(true);
  }

  taskCreated(task: Task): void {
    this.audience([task.createdById, task.assignedToId]).emit(
      'task:created',
      this.safe(task),
    );
  }

  taskUpdated(task: Task): void {
    this.audience([task.createdById, task.assignedToId]).emit(
      'task:updated',
      this.safe(task),
    );
  }

  taskDeleted(id: string, userIds: MaybeId[]): void {
    this.audience(userIds).emit('task:deleted', { id });
  }

  taskRemovedFrom(userId: string, id: string): void {
    this.server.to(userRoom(userId)).emit('task:deleted', { id });
  }

  taskAssigned(userId: string, task: Task): void {
    this.server.to(userRoom(userId)).emit('task:assigned', this.safe(task));
  }

  notify(userId: string, notification: unknown): void {
    this.server
      .to(userRoom(userId))
      .emit('notification:new', this.safe(notification));
  }
}