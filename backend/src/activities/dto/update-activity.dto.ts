import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { CreateActivityDto } from './create-activity.dto';
import { ActivityStatus } from '../enums/activity-status.enum';

export class UpdateActivityDto extends PartialType(
  OmitType(CreateActivityDto, ['departmentId', 'responsibleUserId', 'endAt'] as const),
) {
  @ApiPropertyOptional({ enum: ActivityStatus })
  @IsOptional()
  @IsEnum(ActivityStatus)
  status?: ActivityStatus;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  responsibleUserId?: string | null;

  @ApiPropertyOptional({ example: '2027-02-14T21:00:00-03:00', format: 'date-time', nullable: true })
  @IsOptional()
  @IsDateString()
  endAt?: string | null;
}
