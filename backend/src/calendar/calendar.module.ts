import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesModule } from '../activities/activities.module';
import { Activity } from '../activities/entities/activity.entity';
import { AuthModule } from '../auth/auth.module';
import { User } from '../auth/entities/user.entity';
import { AuthorizationModule } from '../authorization/authorization.module';
import { DiffusionRequest } from '../diffusion-requests/entities/diffusion-request.entity';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';
import { CalendarEvent } from './entities/calendar-event.entity';
import { CalendarEventReminder } from './entities/calendar-event-reminder.entity';
import { CalendarRepository } from './repositories/calendar.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([CalendarEvent, CalendarEventReminder, User, Activity, DiffusionRequest]),
    AuthModule,
    AuthorizationModule,
    ActivitiesModule,
  ],
  controllers: [CalendarController],
  providers: [CalendarRepository, CalendarService],
})
export class CalendarModule {}
