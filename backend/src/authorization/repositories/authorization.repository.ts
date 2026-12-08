import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRoleAssignment } from '../entities/user-role-assignment.entity';

@Injectable()
export class AuthorizationRepository {
  constructor(
    @InjectRepository(UserRoleAssignment)
    private readonly assignments: Repository<UserRoleAssignment>,
  ) {}

  async hasPermission(
    userId: string,
    permissionCode: string,
    departmentId?: string,
  ): Promise<boolean> {
    const query = this.assignments
      .createQueryBuilder('assignment')
      .innerJoin('assignment.user', 'user')
      .innerJoin('assignment.role', 'role')
      .innerJoin('role.permissions', 'permission')
      .where('assignment.user_id = :userId', { userId })
      .andWhere('permission.code = :permissionCode', { permissionCode })
      .andWhere('user.is_active = true')
      .andWhere('assignment.revoked_at IS NULL')
      .andWhere('(assignment.expires_at IS NULL OR assignment.expires_at > :now)', {
        now: new Date(),
      })
      .andWhere(`(
        (role.scope_type = 'global' AND assignment.department_id IS NULL)
        OR (role.scope_type = 'department' AND assignment.department_id IS NOT NULL)
        OR role.scope_type = 'global_or_department'
      )`);

    if (departmentId) {
      query.andWhere(
        '(assignment.department_id IS NULL OR assignment.department_id = :departmentId)',
        { departmentId },
      );
    } else {
      query.andWhere('assignment.department_id IS NULL');
    }

    return (await query.getCount()) > 0;
  }
}
