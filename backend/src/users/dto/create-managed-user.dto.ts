import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateManagedUserDto {
  @ApiProperty({ example: 'persona@dominio.com' })
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @ApiProperty({ example: 'Nombre y apellido', maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  displayName!: string;

  @ApiProperty({ minLength: 14, maxLength: 128, writeOnly: true })
  @IsString()
  @MinLength(14)
  @MaxLength(128)
  initialPassword!: string;
}
