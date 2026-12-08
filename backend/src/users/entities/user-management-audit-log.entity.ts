import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Column,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';

@Entity({ name: 'user_management_audit_logs' })
@Index('IDX_user_management_audit_target', ['target', 'createdAt'])
@Index('IDX_user_management_audit_actor', ['actor', 'createdAt'])
export class UserManagementAuditLog {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actor_user_id', foreignKeyConstraintName: 'FK_user_management_audit_actor' })
  @ApiProperty({ description: 'Actor.', nullable: true })
  actor!: User | null;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'target_user_id', foreignKeyConstraintName: 'FK_user_management_audit_target' })
  @ApiProperty({ description: 'Target.' })
  target!: User;

  @Column({ type: 'varchar', length: 80 })
  @ApiProperty({ description: 'Action.' })
  action!: string;

  @Column({ type: 'jsonb', nullable: true })
  @ApiProperty({ description: 'Metadata.', nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;
}
