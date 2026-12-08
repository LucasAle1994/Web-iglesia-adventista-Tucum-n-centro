import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCalendarEventDto {
  @ApiProperty({ example: 'Culto de acción de gracias' })
  @IsString()
  @MinLength(3)
  @Matches(/\\S/)
  @MaxLength(180)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ example: '2027-03-20T19:00:00-03:00', format: 'date-time' })
  @IsDateString()
  startsAt!: string;

  @ApiPropertyOptional({ example: '2027-03-20T21:00:00-03:00', format: 'date-time' })
  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allDay?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(240)
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Actividad relacionada, si corresponde.' })
  @IsOptional()
  @IsUUID()
  activityId?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Solicitud de difusión relacionada, si corresponde.' })
  @IsOptional()
  @IsUUID()
  diffusionRequestId?: string;
}
