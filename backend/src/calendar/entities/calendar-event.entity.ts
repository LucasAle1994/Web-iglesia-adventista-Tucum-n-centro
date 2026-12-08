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
  id!: string;

  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz', nullable: true })
  endsAt!: Date | null;

  @Column({ name: 'all_day', type: 'boolean', default: false })
  allDay!: boolean;

  @Column({ type: 'varchar', length: 240, nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  category!: string | null;

  @Column({
    type: 'varchar',
    length: 24,
    default: CalendarEventStatus.SCHEDULED,
  })
  status!: CalendarEventStatus;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id', foreignKeyConstraintName: 'FK_calendar_events_created_by' })
  createdBy!: User;

  @ManyToOne(() => Activity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'activity_id', foreignKeyConstraintName: 'FK_calendar_events_activity' })
  activity!: Activity | null;

  @ManyToOne(() => DiffusionRequest, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'diffusion_request_id', foreignKeyConstraintName: 'FK_calendar_events_diffusion_request' })
  diffusionRequest!: DiffusionRequest | null;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
