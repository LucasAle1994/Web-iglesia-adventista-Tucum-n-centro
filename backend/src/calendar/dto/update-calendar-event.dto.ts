import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateCalendarEventDto } from './create-calendar-event.dto';
import { IsIn, IsOptional } from 'class-validator';
import { CalendarEventStatus } from '../enums/calendar-event-status.enum';

export class UpdateCalendarEventDto extends PartialType(CreateCalendarEventDto) {
  @ApiPropertyOptional({ enum: CalendarEventStatus, description: 'Estado operativo del evento.' })
  @IsOptional()
  @IsIn(Object.values(CalendarEventStatus))
  status?: CalendarEventStatus;
}
