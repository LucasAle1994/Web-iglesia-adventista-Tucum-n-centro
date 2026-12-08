import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Check, Column, CreateDateColumn, Entity, ManyToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { Role } from './role.entity';

@Entity({ name: 'permissions' })
@Check('CK_permissions_code_not_empty', 'length(trim("code")) > 0')
export class Permission {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @Column({ type: 'varchar', length: 128, unique: true })
  @ApiProperty({ description: 'Code.' })
  code!: string;

  @Column({ type: 'varchar', length: 64 })
  @ApiProperty({ description: 'Resource.' })
  resource!: string;

  @Column({ type: 'varchar', length: 64 })
  @ApiProperty({ description: 'Action.' })
  action!: string;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Description.', nullable: true })
  description!: string | null;

  @ManyToMany(() => Role, (role) => role.permissions)
  @ApiProperty({ description: 'Roles.', isArray: true })
  roles!: Role[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Updated At.' })
  updatedAt!: Date;
}
