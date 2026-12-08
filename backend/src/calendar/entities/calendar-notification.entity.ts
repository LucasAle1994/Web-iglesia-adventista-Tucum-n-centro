import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  Column,
  Unique,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { CalendarEvent } from './calendar-event.entity';
import { CalendarEventReminder } from './calendar-event-reminder.entity';

@Entity({ name: 'calendar_notifications' })
@Index('IDX_calendar_notifications_recipient_created', ['recipient', 'createdAt'])
@Index('IDX_calendar_notifications_recipient_read', ['recipient', 'readAt'])
@Unique('UQ_calendar_notifications_reminder', ['reminder'])
export class CalendarNotification {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_user_id', foreignKeyConstraintName: 'FK_calendar_notifications_recipient' })
  recipient!: User;

  @ManyToOne(() => CalendarEvent, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_event_id', foreignKeyConstraintName: 'FK_calendar_notifications_event' })
  event!: CalendarEvent;

  @OneToOne(() => CalendarEventReminder, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_event_reminder_id', foreignKeyConstraintName: 'FK_calendar_notifications_reminder' })
  reminder!: CalendarEventReminder;

  @Column({ type: 'varchar', length: 180 })
  title!: string;

  @Column({ type: 'text' })
  message!: string;

  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
