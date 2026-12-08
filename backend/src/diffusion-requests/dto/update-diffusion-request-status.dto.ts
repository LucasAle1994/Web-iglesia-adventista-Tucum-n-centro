import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { DiffusionRequestStatus } from '../enums/diffusion-request-status.enum';

export class UpdateDiffusionRequestStatusDto {
  @ApiProperty({ enum: DiffusionRequestStatus })
  @IsEnum(DiffusionRequestStatus)
  status!: DiffusionRequestStatus;
}
