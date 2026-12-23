import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RealtimeGateway, userRoom } from '../realtime/realtime.gateway';
import { Notification } from './notification.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly repo: Repository<Notification>,
    private readonly realtime: RealtimeGateway,
  ) {}

  // A failed notification must never break the action that caused it
  async send(
    userId: string,
    type: string,
    message: string,
    taskId: string | null,
  ): Promise<void> {
    try {
      const saved = await this.repo.save(
        this.repo.create({ userId, type, message, taskId, isRead: false }),
      );
      this.realtime.notify(userId, saved);
    } catch (err) {
      this.logger.warn(`Could not send a notification: ${String(err)}`);
    }
  }

  // The person acted on the task, so their alerts about it are done
  async clearForUser(userId: string, taskId: string): Promise<void> {
    try {
      const result = await this.repo.delete({ userId, taskId });
      if (result.affected) this.tellCleared(userId, taskId);
    } catch (err) {
      this.logger.warn(`Could not clear notifications: ${String(err)}`);
    }
  }

  // The task is gone, so nobody needs alerts about it any more
  async clearForTask(taskId: string): Promise<void> {
    try {
      const rows = await this.repo.find({ where: { taskId } });
      if (rows.length === 0) return;
      await this.repo.delete({ taskId });
      for (const userId of new Set(rows.map((r) => r.userId))) {
        this.tellCleared(userId, taskId);
      }
    } catch (err) {
      this.logger.warn(`Could not clear notifications: ${String(err)}`);
    }
  }

  private tellCleared(userId: string, taskId: string): void {
    this.realtime.server
      .to(userRoom(userId))
      .emit('notification:cleared', { taskId });
  }

  list(userId: string): Promise<Notification[]> {
    return this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async markRead(id: string, userId: string): Promise<Notification> {
    const item = await this.repo.findOne({ where: { id, userId } });
    if (!item) throw new NotFoundException('Notification not found');
    item.isRead = true;
    return this.repo.save(item);
  }

  async markAllRead(userId: string): Promise<{ updated: boolean }> {
    await this.repo.update({ userId, isRead: false }, { isRead: true });
    return { updated: true };
  }
}