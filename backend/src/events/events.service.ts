import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventLog, EventType } from './event-log.schema';

export interface LogInput {
  type: EventType;
  actorId: string;
  actorName?: string;
  taskId?: string;
  payload?: Record<string, unknown>;
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectModel(EventLog.name) private readonly model: Model<EventLog>,
  ) {}

  async log(input: LogInput): Promise<void> {
    try {
      await this.model.create({ ...input, payload: input.payload ?? {} });
    } catch (err) {
      this.logger.error(`Failed to write event ${input.type}`, err as Error);
    }
  }

  async findAll(filters: { type?: EventType; taskId?: string; limit?: number }) {
    const query: Record<string, unknown> = {};
    if (filters.type) query.type = filters.type;
    if (filters.taskId) query.taskId = filters.taskId;

    const docs = await this.model
      .find(query)
      .sort({ timestamp: -1 })
      .limit(Math.min(filters.limit ?? 50, 200))
      .lean()
      .exec();

    return docs.map((d) => ({
      id: String(d._id),
      type: d.type,
      actorId: d.actorId,
      actorName: d.actorName,
      taskId: d.taskId,
      payload: d.payload,
      timestamp: d.timestamp,
    }));
  }
}