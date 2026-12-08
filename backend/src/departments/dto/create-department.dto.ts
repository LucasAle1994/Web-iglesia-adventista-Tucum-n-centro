import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDepartmentDto {
  @ApiProperty({ example: 'Ministerio de Música' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @ApiPropertyOptional({ example: 'Equipo responsable de la música en los cultos.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: 'Nombre del responsable' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  responsibleName?: string;

  @ApiPropertyOptional({ example: 'contacto@iglesia.org' })
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  contactEmail?: string;

  @ApiPropertyOptional({ example: '+54 381 000 0000' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  contactPhone?: string;

  @ApiPropertyOptional({ example: 'Coordinar con anticipación las fechas especiales.' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  internalNotes?: string;
}
