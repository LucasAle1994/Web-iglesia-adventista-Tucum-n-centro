import { PartialType } from '@nestjs/swagger';
import { CreateActivityDto } from './create-activity.dto';
import { ActivityStatus } from '../enums/activity-status.enum';

export class UpdateActivityDto extends PartialType(CreateActivityDto) {
  status?: ActivityStatus;
}
