import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDiffusionRequestUpdateDto {
  @ApiProperty({ example: 'El diseño está listo para revisión del ministerio.' })
  @IsString()
  @MinLength(2)
  @MaxLength(3000)
  message!: string;
}
