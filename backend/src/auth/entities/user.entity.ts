import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'users' })
export class User {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @Column({ type: 'varchar', length: 320, unique: true })
  @ApiProperty({ description: 'Email.' })
  email!: string;

  @Column({ name: 'display_name', type: 'varchar', length: 120 })
  @ApiProperty({ description: 'Display Name.' })
  displayName!: string;

  @Column({ name: 'password_hash', type: 'text', select: false })
  @ApiHideProperty()
  passwordHash!: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  @ApiProperty({ description: 'Is Active.' })
  isActive!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Updated At.' })
  updatedAt!: Date;
}
