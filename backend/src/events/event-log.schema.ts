import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export enum EventType {
  USER_REGISTERED = 'USER_REGISTERED',
  USER_LOGIN = 'USER_LOGIN',
  USER_CREATED = 'USER_CREATED',
  USER_UPDATED = 'USER_UPDATED',
  USER_ROLE_CHANGED = 'USER_ROLE_CHANGED',
  USER_DEACTIVATED = 'USER_DEACTIVATED',
  USER_REACTIVATED = 'USER_REACTIVATED',
  ROLE_CREATED = 'ROLE_CREATED',
  ROLE_UPDATED = 'ROLE_UPDATED',
  ROLE_DELETED = 'ROLE_DELETED',
  TASK_CREATED = 'TASK_CREATED',
  TASK_UPDATED = 'TASK_UPDATED',
  TASK_ASSIGNED = 'TASK_ASSIGNED',
  TASK_DELETED = 'TASK_DELETED',
}

export type EventLogDocument = HydratedDocument<EventLog>;

@Schema({ collection: 'event_logs', versionKey: false })
export class EventLog {
  @Prop({ required: true, enum: Object.values(EventType), index: true })
  type: EventType;

  @Prop({ required: true })
  actorId: string;

  @Prop()
  actorName?: string;

  @Prop({ index: true })
  taskId?: string;

  @Prop({ type: Object, default: {} })
  payload: Record<string, unknown>;

  @Prop({ default: () => new Date(), index: true })
  timestamp: Date;
}

export const EventLogSchema = SchemaFactory.createForClass(EventLog);
