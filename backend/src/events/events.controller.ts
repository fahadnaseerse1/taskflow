import {
  Controller,
  Get,
  ParseEnumPipe,
  ParseIntPipe,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../common/permissions.decorator';
import { PermissionsGuard } from '../common/permissions.guard';
import { EventType } from './event-log.schema';
import { EventsService } from './events.service';

@Controller('events')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions('activity:view')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  findAll(
    @Query('type', new ParseEnumPipe(EventType, { optional: true }))
    type?: EventType,
    @Query('taskId', new ParseUUIDPipe({ optional: true }))
    taskId?: string,
    @Query('limit', new ParseIntPipe({ optional: true }))
    limit?: number,
  ) {
    return this.events.findAll({ type, taskId, limit });
  }
}