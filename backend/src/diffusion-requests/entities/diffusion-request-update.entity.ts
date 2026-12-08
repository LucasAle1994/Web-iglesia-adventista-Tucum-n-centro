import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { DiffusionRequest } from './diffusion-request.entity';
import { DiffusionRequestStatus } from '../enums/diffusion-request-status.enum';

export type DiffusionRequestUpdateType = 'note' | 'status_changed' | 'assigned';

@Entity({ name: 'diffusion_request_updates' })
@Index('IDX_diffusion_request_updates_request_created', ['request', 'createdAt'])
@Check('CK_diffusion_request_updates_type', '"type" IN (\'note\', \'status_changed\', \'assigned\')')
export class DiffusionRequestUpdate {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => DiffusionRequest, (request) => request.updates, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'diffusion_request_id', foreignKeyConstraintName: 'FK_diffusion_request_updates_request' })
  request!: DiffusionRequest;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id', foreignKeyConstraintName: 'FK_diffusion_request_updates_created_by' })
  createdBy!: User;

  @Column({ type: 'varchar', length: 24 })
  type!: DiffusionRequestUpdateType;

  @Column({ type: 'text' })
  message!: string;

  @Column({ name: 'previous_status', type: 'varchar', length: 32, nullable: true })
  previousStatus!: DiffusionRequestStatus | null;

  @Column({ name: 'new_status', type: 'varchar', length: 32, nullable: true })
  newStatus!: DiffusionRequestStatus | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
