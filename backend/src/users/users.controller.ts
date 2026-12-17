import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../common/permissions.decorator';
import { PermissionsGuard } from '../common/permissions.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  // Includes the role, so the screen can show its name
  @Get('me')
  getMe(@Req() req: { user: { id: string } }) {
    return this.users.findByIdWithRole(req.user.id);
  }

  @Patch('me')
  updateMe(
    @Req() req: { user: { id: string } },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.users.updateProfile(req.user.id, dto);
  }

  @Get('assignable')
  findAssignable() {
    return this.users.findAssignable();
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users:view')
  findAll() {
    return this.users.findAll();
  }
}