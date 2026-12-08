import {
  Check,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
  Column,
} from 'typeorm';
import { Department } from './department.entity';
import { Role } from './role.entity';
import { User } from '../../auth/entities/user.entity';

@Entity({ name: 'user_role_assignments' })
@Index('IDX_user_role_assignments_user_id', ['user'])
@Index('IDX_user_role_assignments_department_id', ['department'])
@Index('UQ_user_role_assignments_active_scope', { synchronize: false })
@Check('CK_user_role_assignments_expiration', '"expires_at" IS NULL OR "expires_at" > "granted_at"')
export class UserRoleAssignment {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_user_role_assignments_user' })
  user!: User;

  @ManyToOne(() => Role, (role) => role.assignments, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'FK_user_role_assignments_role' })
  role!: Role;

  @ManyToOne(() => Department, (department) => department.roleAssignments, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'department_id', foreignKeyConstraintName: 'FK_user_role_assignments_department' })
  department!: Department | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'granted_by_user_id', foreignKeyConstraintName: 'FK_user_role_assignments_granted_by' })
  grantedBy!: User | null;

  @Column({ name: 'granted_at', type: 'timestamptz', default: () => 'now()' })
  grantedAt!: Date;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  revokedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
