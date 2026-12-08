import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RoleScopeType } from '../enums/role-scope-type.enum';
import { Permission } from './permission.entity';
import { UserRoleAssignment } from './user-role-assignment.entity';

@Entity({ name: 'roles' })
@Check('CK_roles_scope_type', '"scope_type" IN (\'global\', \'department\', \'global_or_department\')')
export class Role {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  @ApiProperty({ description: 'Code.' })
  code!: string;

  @Column({ type: 'varchar', length: 120 })
  @ApiProperty({ description: 'Name.' })
  name!: string;

  @Column({ type: 'text', nullable: true })
  @ApiProperty({ description: 'Description.', nullable: true })
  description!: string | null;

  @Column({ name: 'scope_type', type: 'varchar', length: 32 })
  @ApiProperty({ description: 'Scope Type.' })
  scopeType!: RoleScopeType;

  @Column({ name: 'is_system', type: 'boolean', default: true })
  @ApiProperty({ description: 'Is System.' })
  isSystem!: boolean;

  @ManyToMany(() => Permission, (permission) => permission.roles)
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_role_permissions_role' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_role_permissions_permission' },
  })
  @ApiProperty({ description: 'Permissions.', isArray: true })
  permissions!: Permission[];

  @OneToMany(() => UserRoleAssignment, (assignment) => assignment.role)
  @ApiProperty({ description: 'Assignments.', isArray: true })
  assignments!: UserRoleAssignment[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Updated At.' })
  updatedAt!: Date;
}
