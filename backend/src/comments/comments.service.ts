import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationsService } from '../notifications/notifications.service';
import { effectivePermissions } from '../roles/effective-permissions';
import { Task } from '../tasks/task.entity';
import { Actor, TasksService } from '../tasks/tasks.service';
import { UsersService } from '../users/users.service';
import { Comment } from './comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';

const present = (c: Comment) => ({
  id: c.id,
  taskId: c.taskId,
  content: c.content,
  mentions: c.mentions,
  createdAt: c.createdAt,
  author: { id: c.author.id, name: c.author.name },
});

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment) private readonly repo: Repository<Comment>,
    private readonly tasks: TasksService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  // Newest first. Whoever cannot see the task gets "not found".
  async list(taskId: string, actor: Actor) {
    await this.tasks.findOneFor(taskId, actor);
    const rows = await this.repo.find({
      where: { taskId },
      order: { createdAt: 'DESC' },
    });
    return rows.map(present);
  }

  async create(taskId: string, dto: CreateCommentDto, actor: Actor) {
    const task = await this.tasks.findOneFor(taskId, actor);
    const authorName = (await this.users.findById(actor.id)).name;

    // Keep only real, active people who are able to open this task
    const mentioned = await this.mentionable(
      dto.mentionIds ?? [],
      task,
      actor.id,
    );

    const saved = await this.repo.save(
      this.repo.create({
        taskId,
        authorId: actor.id,
        content: dto.content.trim(),
        mentions: mentioned,
      }),
    );

    await this.notifications.clearForUser(actor.id, taskId);

    for (const userId of mentioned) {
      await this.notifications.send(
        userId,
        'TASK_MENTION',
        `${authorName} mentioned you in a comment on "${task.title}"`,
        taskId,
      );
    }

    const others = new Set(
      [task.createdById, task.assignedToId].filter(
        (id): id is string =>
          !!id && id !== actor.id && !mentioned.includes(id),
      ),
    );
    for (const userId of others) {
      await this.notifications.send(
        userId,
        'TASK_COMMENT',
        `${authorName} commented on "${task.title}"`,
        taskId,
      );
    }

    const full = await this.repo.findOneOrFail({ where: { id: saved.id } });
    return present(full);
  }

  private async mentionable(
    ids: string[],
    task: Task,
    authorId: string,
  ): Promise<string[]> {
    const result: string[] = [];
    for (const id of new Set(ids)) {
      if (id === authorId) continue;
      const user = await this.users.findByIdWithRole(id).catch(() => null);
      if (!user || !user.isActive) continue;
      const canOpen =
        effectivePermissions(user).includes('tasks:view-all') ||
        task.createdById === user.id ||
        task.assignedToId === user.id;
      if (canOpen) result.push(user.id);
    }
    return result;
  }
} 