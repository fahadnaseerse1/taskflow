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
import { hasAdminPower } from '../common/role-utils';
import { Task, TaskStatus } from './task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

export interface Actor {
  id: string;
  email?: string;
  role: Role | string;
}

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly repo: Repository<Task>,
    private readonly users: UsersService,
    private readonly events: EventsService,
    private readonly realtime: RealtimeGateway,
  ) {}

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
    }
    return full;
  }

  // Admins see every task. Everyone else sees only tasks assigned to
  // them or created by them, whatever filters they send.
  findAll(
    filters: { status?: TaskStatus; assignedToId?: string },
    actor: Actor,
  ): Promise<Task[]> {
    const base: FindOptionsWhere<Task> = {};
    if (filters.status) base.status = filters.status;
    if (filters.assignedToId) base.assignedToId = filters.assignedToId;

    let where: FindOptionsWhere<Task> | FindOptionsWhere<Task>[];
    if (hasAdminPower(actor.role)) {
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
    this.assertCanEdit(task, actor);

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
    return full;
  }

  async assign(id: string, userId: string, actor: Actor): Promise<Task> {
    const task = await this.findOne(id);
    this.assertCanEdit(task, actor);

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
    if (assignee.id !== actor.id) {
      this.realtime.taskAssigned(assignee.id, full);
    }

    // The previous assignee can no longer see this task, unless they
    // created it or are an admin.
    if (
      previousAssigneeId &&
      previousAssigneeId !== assignee.id &&
      previousAssigneeId !== full.createdById
    ) {
      const previous = await this.users
        .findById(previousAssigneeId)
        .catch(() => null);
      if (previous && !hasAdminPower(previous.role)) {
        this.realtime.taskRemovedFrom(previous.id, id);
      }
    }

    return full;
  }

  async remove(id: string, actor: Actor): Promise<{ deleted: boolean }> {
    const task = await this.findOne(id);
    if (!hasAdminPower(actor.role) && task.createdById !== actor.id) {
      throw new ForbiddenException('Only the creator or an admin can delete');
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
    return { deleted: true };
  }

  private canView(task: Task, actor: Actor): boolean {
    return (
      hasAdminPower(actor.role) ||
      task.createdById === actor.id ||
      task.assignedToId === actor.id
    );
  }

  private assertCanEdit(task: Task, actor: Actor): void {
    const isCreator = task.createdById === actor.id;
    const isAssignee = task.assignedToId === actor.id;
    if (!hasAdminPower(actor.role) && !isCreator && !isAssignee) {
      throw new ForbiddenException('You cannot modify this task');
    }
  }
}