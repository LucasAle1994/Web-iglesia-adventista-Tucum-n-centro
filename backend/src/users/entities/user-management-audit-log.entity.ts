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
  id!: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actor_user_id', foreignKeyConstraintName: 'FK_user_management_audit_actor' })
  actor!: User | null;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'target_user_id', foreignKeyConstraintName: 'FK_user_management_audit_target' })
  target!: User;

  @Column({ type: 'varchar', length: 80 })
  action!: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
