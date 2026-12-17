import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

// Rights that a Super Admin adds from the screen.
// The 16 built-in rights stay in permissions.ts.
@Entity('custom_permissions')
export class CustomPermission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  key: string;

  @Column()
  module: string;

  @Column()
  label: string;

  @CreateDateColumn()
  createdAt: Date;
}