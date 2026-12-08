import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Activity } from '../../activities/entities/activity.entity';
import { DiffusionRequest } from '../../diffusion-requests/entities/diffusion-request.entity';
import { CalendarEventStatus } from '../enums/calendar-event-status.enum';

@Entity({ name: 'calendar_events' })
@Index('IDX_calendar_events_starts_at', ['startsAt'])
@Index('IDX_calendar_events_status_starts_at', ['status', 'startsAt'])
@Index('IDX_calendar_events_activity_id', ['activity'])
@Index('IDX_calendar_events_diffusion_request_id', ['diffusionRequest'])
@Check(
  'CK_calendar_events_date_range',
  '"ends_at" IS NULL OR "ends_at" > "starts_at"',
)
@Check(
  'CK_calendar_events_source_exclusive',
  '"activity_id" IS NULL OR "diffusion_request_id" IS NULL',
)
@Check(
  'CK_calendar_events_status',
  '"status" IN (\'scheduled\', \'completed\', \'cancelled\')',
)
@Check('CK_calendar_events_title_not_empty', 'length(trim("title")) > 0')
export class CalendarEvent {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @Column({ type: 'varchar', length: 180 })
  @ApiProperty({ description: 'Title.' })
  title!: string;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Description.', nullable: true })
  description!: string | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Starts At.' })
  startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz', nullable: true })
  @ApiProperty({ description: 'Ends At.', nullable: true })
  endsAt!: Date | null;

  @Column({ name: 'all_day', type: 'boolean', default: false })
  @ApiProperty({ description: 'All Day.' })
  allDay!: boolean;

  @Column({ type: 'varchar', length: 240, nullable: true })
  @ApiProperty({ description: 'Location.', nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  @ApiProperty({ description: 'Category.', nullable: true })
  category!: string | null;

  @Column({
    type: 'varchar',
    length: 24,
    default: CalendarEventStatus.SCHEDULED,
  })
  @ApiProperty({ description: 'Status.' })
  status!: CalendarEventStatus;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id', foreignKeyConstraintName: 'FK_calendar_events_created_by' })
  @ApiProperty({ description: 'Created By.' })
  createdBy!: User;

  @ManyToOne(() => Activity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'activity_id', foreignKeyConstraintName: 'FK_calendar_events_activity' })
  @ApiProperty({ description: 'Activity.', nullable: true })
  activity!: Activity | null;

  @ManyToOne(() => DiffusionRequest, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'diffusion_request_id', foreignKeyConstraintName: 'FK_calendar_events_diffusion_request' })
  @ApiProperty({ description: 'Diffusion Request.', nullable: true })
  diffusionRequest!: DiffusionRequest | null;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  @ApiProperty({ description: 'Archived At.', nullable: true })
  archivedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Updated At.' })
  updatedAt!: Date;
}
