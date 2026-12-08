import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Activity } from '../../activities/entities/activity.entity';
import { DiffusionRequest } from '../../diffusion-requests/entities/diffusion-request.entity';
import { CalendarEvent } from '../entities/calendar-event.entity';
import { CalendarEventReminder } from '../entities/calendar-event-reminder.entity';

@Injectable()
export class CalendarRepository {
  constructor(
    @InjectRepository(CalendarEvent)
    private readonly events: Repository<CalendarEvent>,
    @InjectRepository(CalendarEventReminder)
    private readonly reminders: Repository<CalendarEventReminder>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    @InjectRepository(DiffusionRequest)
    private readonly requests: Repository<DiffusionRequest>,
  ) {}

  listEvents(): Promise<CalendarEvent[]> {
    return this.events.find({
      where: { archivedAt: IsNull() },
      relations: {
        createdBy: true,
        activity: { department: true },
        diffusionRequest: { department: true },
      },
      order: { startsAt: 'ASC', createdAt: 'DESC' },
    });
  }

  findEvent(id: string): Promise<CalendarEvent | null> {
    return this.events.findOne({
      where: { id, archivedAt: IsNull() },
      relations: {
        createdBy: true,
        activity: { department: true },
        diffusionRequest: { department: true },
      },
    });
  }

  findActivity(id: string): Promise<Activity | null> {
    return this.activities.findOne({
      where: { id, archivedAt: IsNull() },
      relations: { department: true },
    });
  }

  findDiffusionRequest(id: string): Promise<DiffusionRequest | null> {
    return this.requests.findOne({
      where: { id },
      relations: { department: true },
    });
  }

  findActiveUser(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id, isActive: true } });
  }

  saveEvent(event: CalendarEvent): Promise<CalendarEvent> {
    return this.events.save(event);
  }

  listUserReminders(userId: string): Promise<CalendarEventReminder[]> {
    return this.reminders.find({
      where: { recipient: { id: userId }, status: 'scheduled' },
      relations: {
        event: {
          createdBy: true,
          activity: { department: true },
          diffusionRequest: { department: true },
        },
      },
      order: { scheduledAt: 'ASC' },
    });
  }

  findReminder(id: string): Promise<CalendarEventReminder | null> {
    return this.reminders.findOne({
      where: { id },
      relations: { recipient: true, event: true },
    });
  }

  saveReminder(reminder: CalendarEventReminder): Promise<CalendarEventReminder> {
    return this.reminders.save(reminder);
  }
}
