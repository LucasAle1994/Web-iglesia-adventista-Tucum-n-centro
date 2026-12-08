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
import { CalendarEvent } from './calendar-event.entity';

@Entity({ name: 'calendar_event_reminders' })
@Index('IDX_calendar_event_reminders_user_scheduled', ['recipient', 'scheduledAt'])
@Index('IDX_calendar_event_reminders_event', ['event'])
@Check(
  'CK_calendar_event_reminders_status',
  '"status" IN (\'scheduled\', \'cancelled\')',
)
export class CalendarEventReminder {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => CalendarEvent, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_event_id', foreignKeyConstraintName: 'FK_calendar_event_reminders_event' })
  event!: CalendarEvent;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_user_id', foreignKeyConstraintName: 'FK_calendar_event_reminders_recipient' })
  recipient!: User;

  @Column({ name: 'scheduled_at', type: 'timestamptz' })
  scheduledAt!: Date;

  @Column({ type: 'varchar', length: 24, default: 'scheduled' })
  status!: 'scheduled' | 'cancelled';

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt!: Date | null;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
