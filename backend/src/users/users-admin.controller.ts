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
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { Role } from './user.entity';
import { AdminActor, UsersAdminService } from './users-admin.service';
import { CreateUserDto } from './dto/create-user.dto';
import { EditUserDto } from './dto/edit-user.dto';
import { ChangeRoleDto } from './dto/change-role.dto';
import { SetActiveDto } from './dto/set-active.dto';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class UsersAdminController {
  constructor(private readonly admin: UsersAdminService) {}

  @Post()
  create(@Body() dto: CreateUserDto, @Req() req: { user: AdminActor }) {
    return this.admin.create(dto, req.user);
  }

  @Patch(':id')
  edit(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EditUserDto,
    @Req() req: { user: AdminActor },
  ) {
    return this.admin.edit(id, dto, req.user);
  }

  @Patch(':id/role')
  changeRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
    @Req() req: { user: AdminActor },
  ) {
    return this.admin.changeRole(id, dto.role, req.user);
  }

  @Patch(':id/active')
  setActive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetActiveDto,
    @Req() req: { user: AdminActor },
  ) {
    return this.admin.setActive(id, dto.isActive, req.user);
  }
}