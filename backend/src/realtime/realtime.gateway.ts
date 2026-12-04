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

export const TASKS_ROOM = 'tasks';
export const userRoom = (userId: string) => `user:${userId}`;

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

      client.data.userId = payload.sub;
      await client.join([TASKS_ROOM, userRoom(payload.sub)]);
      this.logger.log(`Client connected: user ${payload.sub}`);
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

  taskCreated(task: unknown): void {
    this.server.to(TASKS_ROOM).emit('task:created', this.safe(task));
  }

  taskUpdated(task: unknown): void {
    this.server.to(TASKS_ROOM).emit('task:updated', this.safe(task));
  }

  taskDeleted(id: string): void {
    this.server.to(TASKS_ROOM).emit('task:deleted', { id });
  }

  taskAssigned(userId: string, task: unknown): void {
    this.server.to(userRoom(userId)).emit('task:assigned', this.safe(task));
  }
}