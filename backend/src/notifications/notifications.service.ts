import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { Notification } from './notification.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly repo: Repository<Notification>,
    private readonly realtime: RealtimeGateway,
  ) {}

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