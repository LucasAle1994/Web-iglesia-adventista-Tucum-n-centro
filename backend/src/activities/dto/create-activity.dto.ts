import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ActivityVisibility } from '../enums/activity-visibility.enum';

export class CreateActivityDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  departmentId!: string;

  @ApiProperty({ example: 'Encuentro de jóvenes' })
  @IsString()
  @MinLength(4)
  @Matches(/\\S/)
  @MaxLength(160)
  title!: string;

  @ApiPropertyOptional({ example: 'Actividad organizada por el departamento.' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ example: 'Encuentro' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiProperty({ example: '2027-02-14T19:00:00-03:00', format: 'date-time' })
  @IsDateString()
  startAt!: string;

  @ApiPropertyOptional({ example: '2027-02-14T21:00:00-03:00', format: 'date-time' })
  @IsOptional()
  @IsDateString()
  endAt?: string;

  @ApiPropertyOptional({ example: 'Salón principal' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  location?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  responsibleUserId?: string;

  @ApiPropertyOptional({ enum: ActivityVisibility, default: ActivityVisibility.INTERNAL })
  @IsOptional()
  @IsEnum(ActivityVisibility)
  visibility?: ActivityVisibility;

  @ApiPropertyOptional({ example: 'Coordinar apertura del salón.' })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  internalNotes?: string;
}
