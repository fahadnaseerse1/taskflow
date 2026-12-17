import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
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
import { CreatePermissionDto } from './dto/create-permission.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RoleActor, RolesService } from './roles.service';

@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  // The Users page needs role names too, so either right is enough
  @Get()
  list(@Req() req: { user: RoleActor }) {
    const held = req.user.permissions;
    if (!held.includes('roles:view') && !held.includes('users:view')) {
      throw new ForbiddenException('You cannot see the roles');
    }
    return this.roles.list();
  }

  // The catalogue of rights, grouped by module on the screen
  @Get('permissions')
  @RequirePermissions('roles:view')
  permissions() {
    return this.roles.listPermissions();
  }

  // The service also checks that the person is a Super Admin
  @Post('permissions')
  @RequirePermissions('roles:create')
  createPermission(
    @Body() dto: CreatePermissionDto,
    @Req() req: { user: RoleActor },
  ) {
    return this.roles.createPermission(dto, req.user);
  }

  @Post()
  @RequirePermissions('roles:create')
  create(@Body() dto: CreateRoleDto, @Req() req: { user: RoleActor }) {
    return this.roles.create(dto, req.user);
  }

  @Patch(':id')
  @RequirePermissions('roles:edit')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoleDto,
    @Req() req: { user: RoleActor },
  ) {
    return this.roles.update(id, dto, req.user);
  }

  @Delete(':id')
  @RequirePermissions('roles:delete')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: RoleActor },
  ) {
    return this.roles.remove(id, req.user);
  }
}