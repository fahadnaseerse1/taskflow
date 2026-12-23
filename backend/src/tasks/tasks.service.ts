import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Role } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { EventsService } from '../events/events.service';
import { EventType } from '../events/event-log.schema';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { effectivePermissions } from '../roles/effective-permissions';
import { Task, TaskStatus } from './task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

export interface Actor {
  id: string;
  email?: string;
  role: Role | string;
  permissions?: string[];
}

const has = (actor: Actor, key: string) =>
  actor.permissions?.includes(key) ?? false;

const STATUS_TEXT: Record<string, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

const PRIORITY_TEXT: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly repo: Repository<Task>,
    private readonly users: UsersService,
    private readonly events: EventsService,
    private readonly realtime: RealtimeGateway,
    private readonly notifications: NotificationsService,
  ) {}

  private async actorName(actor: Actor): Promise<string> {
    try {
      return (await this.users.findById(actor.id)).name;
    } catch {
      return actor.email ?? 'Someone';
    }
  }

  async create(dto: CreateTaskDto, actor: Actor): Promise<Task> {
    if (dto.assignedToId) await this.users.findById(dto.assignedToId);

    const task = this.repo.create({
      title: dto.title,
      description: dto.description ?? null,
      status: dto.status,
      priority: dto.priority,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      createdById: actor.id,
      assignedToId: dto.assignedToId ?? null,
    });
    const saved = await this.repo.save(task);

    await this.events.log({
      type: EventType.TASK_CREATED,
      actorId: actor.id,
      actorName: actor.email,
      taskId: saved.id,
      payload: { title: saved.title, assignedToId: saved.assignedToId },
    });

    const full = await this.findOne(saved.id);
    this.realtime.taskCreated(full);
    if (full.assignedToId && full.assignedToId !== actor.id) {
      this.realtime.taskAssigned(full.assignedToId, full);
      await this.notifications.send(
        full.assignedToId,
        'TASK_ASSIGNED',
        `${await this.actorName(actor)} assigned you "${full.title}"`,
        full.id,
      );
    }
    return full;
  }

  // People with "see every task" get everything. Everyone else gets only
  // tasks assigned to them or created by them, whatever filters they send.
  findAll(
    filters: { status?: TaskStatus; assignedToId?: string },
    actor: Actor,
  ): Promise<Task[]> {
    const base: FindOptionsWhere<Task> = {};
    if (filters.status) base.status = filters.status;
    if (filters.assignedToId) base.assignedToId = filters.assignedToId;

    let where: FindOptionsWhere<Task> | FindOptionsWhere<Task>[];
    if (has(actor, 'tasks:view-all')) {
      where = base;
    } else if (!filters.assignedToId || filters.assignedToId === actor.id) {
      where = [
        { ...base, assignedToId: actor.id },
        { ...base, createdById: actor.id },
      ];
    } else {
      // Asking for someone else's tasks only returns the ones this user
      // created for that person.
      where = [{ ...base, createdById: actor.id }];
    }

    return this.repo.find({ where, order: { createdAt: 'DESC' } });
  }

  // Internal lookup with no visibility check
  async findOne(id: string): Promise<Task> {
    const task = await this.repo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  // For API requests. A task you may not see looks like it does not exist.
  async findOneFor(id: string, actor: Actor): Promise<Task> {
    const task = await this.findOne(id);
    if (!this.canView(task, actor)) throw new NotFoundException('Task not found');
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, actor: Actor): Promise<Task> {
    const task = await this.findOne(id);
    this.assertOwnOr(task, actor, 'tasks:update-any');

    const before = {
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      priority: task.priority,
      due: task.dueDate ? new Date(task.dueDate).getTime() : null,
    };

    if (dto.title !== undefined) task.title = dto.title;
    if (dto.description !== undefined) task.description = dto.description;
    if (dto.status !== undefined) task.status = dto.status;
    if (dto.priority !== undefined) task.priority = dto.priority;
    if (dto.dueDate !== undefined) task.dueDate = new Date(dto.dueDate);

    await this.repo.save(task);

    await this.events.log({
      type: EventType.TASK_UPDATED,
      actorId: actor.id,
      actorName: actor.email,
      taskId: id,
      payload: { changes: { ...dto } },
    });

    const full = await this.findOne(id);
    this.realtime.taskUpdated(full);

    // The person who worked on the task has dealt with its alerts
    await this.notifications.clearForUser(actor.id, id);

    // What really changed, in words
    const changes: string[] = [];
    if (full.title !== before.title) changes.push('title');
    if ((full.description ?? '') !== before.description) {
      changes.push('description');
    }
    if (full.status !== before.status) {
      changes.push(`status to ${STATUS_TEXT[full.status] ?? full.status}`);
    }
    if (full.priority !== before.priority) {
      changes.push(`priority to ${PRIORITY_TEXT[full.priority] ?? full.priority}`);
    }
    const due = full.dueDate ? new Date(full.dueDate).getTime() : null;
    if (due !== before.due) changes.push('due date');

    if (changes.length > 0) {
      const name = await this.actorName(actor);
      let message: string;
      if (changes.length > 1) {
        message = `${name} updated "${full.title}" (${changes.join(', ')})`;
      } else if (full.status !== before.status) {
        message = `${name} moved "${full.title}" to ${
          STATUS_TEXT[full.status] ?? full.status
        }`;
      } else {
        message = `${name} changed the ${changes[0].replace(
          ' to ' + (PRIORITY_TEXT[full.priority] ?? ''),
          '',
        )} of "${full.title}"`;
      }

      const recipients = new Set(
        [full.createdById, full.assignedToId].filter(
          (userId): userId is string => !!userId && userId !== actor.id,
        ),
      );
      for (const userId of recipients) {
        await this.notifications.send(userId, 'TASK_UPDATED', message, full.id);
      }
    }
    return full;
  }

  async assign(id: string, userId: string, actor: Actor): Promise<Task> {
    const task = await this.findOne(id);
    this.assertOwnOr(task, actor, 'tasks:assign-any');

    const previousAssigneeId = task.assignedToId;
    const assignee = await this.users.findById(userId);
    task.assignedTo = assignee;
    task.assignedToId = assignee.id;

    await this.repo.save(task);

    await this.events.log({
      type: EventType.TASK_ASSIGNED,
      actorId: actor.id,
      actorName: actor.email,
      taskId: id,
      payload: {
        title: task.title,
        assigneeId: assignee.id,
        assigneeEmail: assignee.email,
      },
    });

    const full = await this.findOne(id);
    this.realtime.taskUpdated(full);

    await this.notifications.clearForUser(actor.id, id);

    if (assignee.id !== actor.id) {
      this.realtime.taskAssigned(assignee.id, full);
      if (previousAssigneeId !== assignee.id) {
        await this.notifications.send(
          assignee.id,
          'TASK_ASSIGNED',
          `${await this.actorName(actor)} assigned you "${full.title}"`,
          full.id,
        );
      }
    }

    // The previous assignee can no longer see this task, unless they
    // created it or may see every task.
    if (
      previousAssigneeId &&
      previousAssigneeId !== assignee.id &&
      previousAssigneeId !== full.createdById
    ) {
      const previous = await this.users
        .findByIdWithRole(previousAssigneeId)
        .catch(() => null);
      if (
        previous &&
        !effectivePermissions(previous).includes('tasks:view-all')
      ) {
        this.realtime.taskRemovedFrom(previous.id, id);
      }
    }

    return full;
  }

  async remove(id: string, actor: Actor): Promise<{ deleted: boolean }> {
    const task = await this.findOne(id);
    if (!has(actor, 'tasks:delete-any') && task.createdById !== actor.id) {
      throw new ForbiddenException('You cannot delete this task');
    }

    // Remember who could see it, because removing clears the entity's id
    const { createdById, assignedToId } = task;
    const title = task.title;
    await this.repo.remove(task);

    await this.events.log({
      type: EventType.TASK_DELETED,
      actorId: actor.id,
      actorName: actor.email,
      taskId: id,
      payload: { title },
    });

    this.realtime.taskDeleted(id, [createdById, assignedToId]);
    await this.notifications.clearForTask(id);
    return { deleted: true };
  }

  private canView(task: Task, actor: Actor): boolean {
    return (
      has(actor, 'tasks:view-all') ||
      task.createdById === actor.id ||
      task.assignedToId === actor.id
    );
  }

  private assertOwnOr(task: Task, actor: Actor, key: string): void {
    const own =
      task.createdById === actor.id || task.assignedToId === actor.id;
    if (!own && !has(actor, key)) {
      throw new ForbiddenException('You cannot modify this task');
    }
  }
}