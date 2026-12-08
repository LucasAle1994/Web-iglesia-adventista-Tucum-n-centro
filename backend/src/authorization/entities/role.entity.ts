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
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  code!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'scope_type', type: 'varchar', length: 32 })
  scopeType!: RoleScopeType;

  @Column({ name: 'is_system', type: 'boolean', default: true })
  isSystem!: boolean;

  @ManyToMany(() => Permission, (permission) => permission.roles)
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_role_permissions_role' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_role_permissions_permission' },
  })
  permissions!: Permission[];

  @OneToMany(() => UserRoleAssignment, (assignment) => assignment.role)
  assignments!: UserRoleAssignment[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
