import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Department } from '../../authorization/entities/department.entity';
import { DiffusionRequestStatus } from '../enums/diffusion-request-status.enum';
import { DiffusionRequestType } from '../enums/diffusion-request-type.enum';
import { DiffusionRequestAttachment } from './diffusion-request-attachment.entity';
import { DiffusionRequestUpdate } from './diffusion-request-update.entity';

@Entity({ name: 'diffusion_requests' })
@Index('IDX_diffusion_requests_department_created', { synchronize: false })
@Index('IDX_diffusion_requests_assigned_status', ['assignedTo', 'status'])
@Index('IDX_diffusion_requests_status_created', { synchronize: false })
@Check('CK_diffusion_requests_status', '"status" IN (\'submitted\', \'reviewing\', \'in_progress\', \'needs_information\', \'completed\', \'rejected\')')
@Check('CK_diffusion_requests_type', '"request_type" IN (\'social_media\', \'graphic_design\', \'video\', \'photography\', \'announcement\', \'event_coverage\', \'other\')')
@Check('CK_diffusion_requests_title_not_empty', 'length(trim("title")) > 0')
@Check('CK_diffusion_requests_description_not_empty', 'length(trim("description")) > 0')
export class DiffusionRequest {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => Department, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'department_id', foreignKeyConstraintName: 'FK_diffusion_requests_department' })
  department!: Department;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id', foreignKeyConstraintName: 'FK_diffusion_requests_created_by' })
  createdBy!: User;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_user_id', foreignKeyConstraintName: 'FK_diffusion_requests_assigned_to' })
  assignedTo!: User | null;

  @Column({ type: 'varchar', length: 160 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text' })
  objective!: string;

  @Column({ name: 'contact_name', type: 'varchar', length: 120 })
  contactName!: string;

  @Column({ name: 'contact_phone', type: 'varchar', length: 40 })
  contactPhone!: string;

  @Column({ name: 'contact_email', type: 'varchar', length: 320 })
  contactEmail!: string;

  @Column({ name: 'event_date', type: 'date' })
  eventDate!: string;

  @Column({ name: 'event_time', type: 'time', nullable: true })
  eventTime!: string | null;

  @Column({ type: 'varchar', length: 240 })
  location!: string;

  @Column({ name: 'target_audience', type: 'varchar', length: 500 })
  targetAudience!: string;

  @Column({ name: 'open_to_public', type: 'boolean', default: false })
  openToPublic!: boolean;

  @Column({ name: 'publication_text', type: 'text', nullable: true })
  publicationText!: string | null;

  @Column({ name: 'required_information', type: 'text', nullable: true })
  requiredInformation!: string | null;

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

  @OneToMany(() => DiffusionRequestAttachment, (attachment) => attachment.request)
  attachments!: DiffusionRequestAttachment[];

  @OneToMany(() => DiffusionRequestUpdate, (update) => update.request)
  updates!: DiffusionRequestUpdate[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
