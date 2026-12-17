import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../common/permissions.decorator';
import { PermissionsGuard } from '../common/permissions.guard';
import { TaskStatus } from './task.entity';
import { Actor, TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  @UseGuards(PermissionsGuard)
  @RequirePermissions('tasks:create')
  create(@Body() dto: CreateTaskDto, @Req() req: { user: Actor }) {
    return this.tasks.create(dto, req.user);
  }

  @Get()
  findAll(
    @Query('status', new ParseEnumPipe(TaskStatus, { optional: true }))
    status: TaskStatus | undefined,
    @Query('assignedToId', new ParseUUIDPipe({ optional: true }))
    assignedToId: string | undefined,
    @Req() req: { user: Actor },
  ) {
    return this.tasks.findAll({ status, assignedToId }, req.user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: Actor },
  ) {
    return this.tasks.findOneFor(id, req.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTaskDto,
    @Req() req: { user: Actor },
  ) {
    return this.tasks.update(id, dto, req.user);
  }

  @Patch(':id/assign')
  assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignTaskDto,
    @Req() req: { user: Actor },
  ) {
    return this.tasks.assign(id, dto.userId, req.user);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: Actor },
  ) {
    return this.tasks.remove(id, req.user);
  }
}