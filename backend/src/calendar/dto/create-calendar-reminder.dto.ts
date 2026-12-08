import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class CreateCalendarReminderDto {
  @ApiProperty({ example: '2027-03-20T18:00:00-03:00', format: 'date-time' })
  @IsDateString()
  scheduledAt!: string;
}
