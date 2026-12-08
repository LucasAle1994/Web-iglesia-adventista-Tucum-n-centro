import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignDiffusionRequestDto {
  @ApiProperty({ format: 'uuid', description: 'Usuario activo del equipo de Comunicaciones.' })
  @IsUUID()
  userId!: string;
}
