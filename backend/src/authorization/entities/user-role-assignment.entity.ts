import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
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
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_user_role_assignments_user' })
  @ApiProperty({ description: 'User.' })
  user!: User;

  @ManyToOne(() => Role, (role) => role.assignments, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'FK_user_role_assignments_role' })
  @ApiProperty({ description: 'Role.' })
  role!: Role;

  @ManyToOne(() => Department, (department) => department.roleAssignments, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'department_id', foreignKeyConstraintName: 'FK_user_role_assignments_department' })
  @ApiProperty({ description: 'Department.', nullable: true })
  department!: Department | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'granted_by_user_id', foreignKeyConstraintName: 'FK_user_role_assignments_granted_by' })
  @ApiProperty({ description: 'Granted By.', nullable: true })
  grantedBy!: User | null;

  @Column({ name: 'granted_at', type: 'timestamptz', default: () => 'now()' })
  @ApiProperty({ description: 'Granted At.' })
  grantedAt!: Date;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  @ApiProperty({ description: 'Expires At.', nullable: true })
  expiresAt!: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  @ApiProperty({ description: 'Revoked At.', nullable: true })
  revokedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Updated At.' })
  updatedAt!: Date;
}
