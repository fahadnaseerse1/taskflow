import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsModule } from '../events/events.module';
import { User } from '../users/user.entity';
import { CustomPermission } from './custom-permission.entity';
import { AccessRole } from './role.entity';
import { RolesBootstrapService } from './roles-bootstrap.service';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([AccessRole, CustomPermission, User]),
    EventsModule,
  ],
  controllers: [RolesController],
  providers: [RolesBootstrapService, RolesService],
})
export class RolesModule {}