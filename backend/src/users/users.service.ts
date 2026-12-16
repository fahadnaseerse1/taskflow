import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { LEGACY_ROLE_NAMES, legacyRoleFor } from '../roles/legacy-role';
import { AccessRole } from '../roles/role.entity';
import { Role, User } from './user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    @InjectRepository(AccessRole) private readonly roles: Repository<AccessRole>,
  ) {}

  async roleIdFor(role: Role): Promise<string | null> {
    const found = await this.roles.findOne({
      where: { name: LEGACY_ROLE_NAMES[role] },
    });
    return found?.id ?? null;
  }

  async findRoleById(id: string): Promise<AccessRole> {
    const role = await this.roles.findOne({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  // Every new user is linked to an access role, so they get real rights
  async create(data: Partial<User>): Promise<User> {
    if (data.roleId) {
      const role = await this.findRoleById(data.roleId);
      return this.repo.save(
        this.repo.create({ ...data, roleId: role.id, role: legacyRoleFor(role.name) }),
      );
    }
    const roleId = await this.roleIdFor(data.role ?? Role.USER);
    return this.repo.save(this.repo.create({ ...data, roleId }));
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOne({ where: { email } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // Includes the linked role, so the rights can be worked out
  async findByIdWithRole(id: string): Promise<User> {
    const user = await this.repo.findOne({
      where: { id },
      relations: { accessRole: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  findAll(): Promise<User[]> {
    return this.repo.find({
      relations: { accessRole: true },
      order: { createdAt: 'ASC' },
    });
  }

  // Only active users can receive tasks
  findAssignable(): Promise<{ id: string; name: string; email: string }[]> {
    return this.repo.find({
      where: { isActive: true },
      select: { id: true, name: true, email: true },
      order: { name: 'ASC' },
    });
  }

  countActiveSuperAdmins(): Promise<number> {
    return this.repo.count({
      where: { role: Role.SUPER_ADMIN, isActive: true },
    });
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    const user = await this.findById(id);
    return this.repo.save(Object.assign(user, data));
  }

  // Changes the role link and the old role together, so they cannot disagree
  async setAccessRole(id: string, roleId: string): Promise<User> {
    const user = await this.findById(id);
    const role = await this.findRoleById(roleId);
    user.roleId = role.id;
    user.role = legacyRoleFor(role.name);
    return this.repo.save(user);
  }

  async updateProfile(id: string, dto: UpdateProfileDto): Promise<User> {
    const changes: Partial<User> = {};
    if (dto.name) changes.name = dto.name;
    if (dto.password) {
      changes.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    return this.update(id, changes);
  }
}
