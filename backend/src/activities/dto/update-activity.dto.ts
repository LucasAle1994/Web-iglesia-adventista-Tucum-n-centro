import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { CreateActivityDto } from './create-activity.dto';
import { ActivityStatus } from '../enums/activity-status.enum';

export class UpdateActivityDto extends PartialType(
  OmitType(CreateActivityDto, ['departmentId', 'responsibleUserId'] as const),
) {
  @ApiPropertyOptional({ enum: ActivityStatus })
  @IsOptional()
  @IsEnum(ActivityStatus)
  status?: ActivityStatus;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  responsibleUserId?: string | null;
}
