import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { Role } from '../user.entity';

export class ChangeRoleDto {
  @IsOptional()
  @IsUUID()
  roleId?: string;

  // The old way of choosing a role. Still accepted.
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
