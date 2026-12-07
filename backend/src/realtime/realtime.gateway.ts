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
import { hasAdminPower } from '../common/role-utils';
import { Task } from '../tasks/task.entity';
import { UsersService } from '../users/users.service';

export const ADMINS_ROOM = 'admins';
export const userRoom = (userId: string) => `user:${userId}`;

type MaybeId = string | null | undefined;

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

      // The role comes from the database, not from the token
      const user = await this.users.findById(payload.sub);

      const rooms = [userRoom(user.id)];
      if (hasAdminPower(user.role)) rooms.push(ADMINS_ROOM);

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

  // Applies the @Exclude() rules (for example passwordHash) that normally
  // run only for HTTP responses, so nothing private leaves through a socket.
  private safe(task: unknown): unknown {
    return instanceToPlain(task);
  }

  // Admins plus the given users, each socket receiving the event once
  private audience(userIds: MaybeId[]) {
    let target = this.server.to(ADMINS_ROOM);
    for (const id of new Set(userIds)) {
      if (id) target = target.to(userRoom(id));
    }
    return target;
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

  // Tells one person to drop a task from their list (for example after a
  // reassignment), without deleting it for anyone else.
  taskRemovedFrom(userId: string, id: string): void {
    this.server.to(userRoom(userId)).emit('task:deleted', { id });
  }

  taskAssigned(userId: string, task: Task): void {
    this.server.to(userRoom(userId)).emit('task:assigned', this.safe(task));
  }
}