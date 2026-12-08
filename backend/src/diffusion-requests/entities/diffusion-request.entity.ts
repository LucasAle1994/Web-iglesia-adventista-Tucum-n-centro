import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Department } from '../../authorization/entities/department.entity';
import { DiffusionRequestStatus } from '../enums/diffusion-request-status.enum';
import { DiffusionRequestType } from '../enums/diffusion-request-type.enum';

@Entity({ name: 'diffusion_requests' })
@Check('CK_diffusion_requests_status', '"status" IN (\'submitted\', \'reviewing\', \'in_progress\', \'needs_information\', \'completed\', \'rejected\')')
@Check('CK_diffusion_requests_type', '"request_type" IN (\'social_media\', \'graphic_design\', \'video\', \'photography\', \'announcement\', \'event_coverage\', \'other\')')
export class DiffusionRequest {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => Department, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'department_id' })
  department!: Department;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdBy!: User;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_user_id' })
  assignedTo!: User | null;

  @Column({ type: 'varchar', length: 160 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'request_type', type: 'varchar', length: 32 })
  requestType!: DiffusionRequestType;

  @Column({ name: 'desired_date', type: 'date', nullable: true })
  desiredDate!: string | null;

  @Column({
    type: 'varchar',
    length: 32,
    default: DiffusionRequestStatus.SUBMITTED,
  })
  status!: DiffusionRequestStatus;

  @Column({ name: 'communications_notes', type: 'text', nullable: true })
  communicationsNotes!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
