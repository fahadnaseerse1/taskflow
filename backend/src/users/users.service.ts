import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role, User } from './user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  create(data: Partial<User>): Promise<User> {
    return this.repo.save(this.repo.create(data));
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
    return this.repo.find({ order: { createdAt: 'ASC' } });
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

  async updateProfile(id: string, dto: UpdateProfileDto): Promise<User> {
    const changes: Partial<User> = {};
    if (dto.name) changes.name = dto.name;
    if (dto.password) {
      changes.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    return this.update(id, changes);
  }
}
