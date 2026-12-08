import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { DiffusionRequestType } from '../enums/diffusion-request-type.enum';

export class CreateDiffusionRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  departmentId!: string;

  @ApiProperty({ example: 'Diseño para el programa especial' })
  @IsString()
  @MinLength(4)
  @MaxLength(160)
  title!: string;

  @ApiProperty({ example: 'Necesitamos una pieza para anunciar el programa del sábado...' })
  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description!: string;

  @ApiProperty({ enum: DiffusionRequestType })
  @IsEnum(DiffusionRequestType)
  requestType!: DiffusionRequestType;

  @ApiPropertyOptional({ example: '2027-01-20', format: 'date' })
  @IsOptional()
  @IsDateString({ strict: true })
  desiredDate?: string;
}
