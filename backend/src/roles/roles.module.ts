import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { AccessRole } from './role.entity';
import { RolesBootstrapService } from './roles-bootstrap.service';

@Module({
  imports: [TypeOrmModule.forFeature([AccessRole, User])],
  providers: [RolesBootstrapService],
})
export class RolesModule {}
