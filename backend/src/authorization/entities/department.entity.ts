import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Check, Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { UserRoleAssignment } from './user-role-assignment.entity';

@Entity({ name: 'departments' })
@Check('CK_departments_code_not_empty', 'length(trim("code")) > 0')
export class Department {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  @ApiProperty({ description: 'Code.' })
  code!: string;

  @Column({ type: 'varchar', length: 160 })
  @ApiProperty({ description: 'Name.' })
  name!: string;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Description.', nullable: true })
  description!: string | null;

  @Column({ name: 'responsible_name', type: 'varchar', length: 160, nullable: true })
  @ApiProperty({ description: 'Responsible Name.', nullable: true })
  responsibleName!: string | null;

  @Column({ name: 'contact_email', type: 'varchar', length: 254, nullable: true })
  @ApiProperty({ description: 'Contact Email.', nullable: true })
  contactEmail!: string | null;

  @Column({ name: 'contact_phone', type: 'varchar', length: 40, nullable: true })
  @ApiProperty({ description: 'Contact Phone.', nullable: true })
  contactPhone!: string | null;

  @Column({ name: 'internal_notes', type: 'text', nullable: true })
  @ApiProperty({ description: 'Internal Notes.', nullable: true })
  internalNotes!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  @ApiProperty({ description: 'Is Active.' })
  isActive!: boolean;

  @OneToMany(() => UserRoleAssignment, (assignment) => assignment.department)
  @ApiProperty({ description: 'Role Assignments.', isArray: true })
  roleAssignments!: UserRoleAssignment[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Updated At.' })
  updatedAt!: Date;
}
