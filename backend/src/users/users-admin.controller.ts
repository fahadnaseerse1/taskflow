import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../common/permissions.decorator';
import { PermissionsGuard } from '../common/permissions.guard';
import { AdminActor, UsersAdminService } from './users-admin.service';
import { CreateUserDto } from './dto/create-user.dto';
import { EditUserDto } from './dto/edit-user.dto';
import { ChangeRoleDto } from './dto/change-role.dto';
import { SetActiveDto } from './dto/set-active.dto';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersAdminController {
  constructor(private readonly admin: UsersAdminService) {}

  @Post()
  @RequirePermissions('users:create')
  create(@Body() dto: CreateUserDto, @Req() req: { user: AdminActor }) {
    return this.admin.create(dto, req.user);
  }

  @Patch(':id')
  @RequirePermissions('users:edit')
  edit(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditUserDto,
    @Req() req: { user: AdminActor },
  ) {
    return this.admin.edit(id, dto, req.user);
  }

  @Patch(':id/role')
  @RequirePermissions('users:change-role')
  changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
    @Req() req: { user: AdminActor },
  ) {
    return this.admin.changeRole(id, dto, req.user);
  }

  @Patch(':id/active')
  @RequirePermissions('users:deactivate')
  setActive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetActiveDto,
    @Req() req: { user: AdminActor },
  ) {
    return this.admin.setActive(id, dto.isActive, req.user);
  }
}