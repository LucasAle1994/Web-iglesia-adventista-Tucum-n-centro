import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AuthSession } from '../auth/entities/auth-session.entity';
import { User } from '../auth/entities/user.entity';
import { Department } from '../authorization/entities/department.entity';
import { Role } from '../authorization/entities/role.entity';
import { UserRoleAssignment } from '../authorization/entities/user-role-assignment.entity';
import { UserManagementAuditLog } from './entities/user-management-audit-log.entity';

@Injectable()
export class UserManagementRepository {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Role)
    private readonly roles: Repository<Role>,
    @InjectRepository(Department)
    private readonly departments: Repository<Department>,
    @InjectRepository(UserRoleAssignment)
    private readonly assignments: Repository<UserRoleAssignment>,
    private readonly dataSource: DataSource,
  ) {}

  async listUsers(
    page: number,
    pageSize: number,
    search?: string,
  ): Promise<[User[], number]> {
    const query = this.users.createQueryBuilder('user');

    if (search?.trim()) {
      query.andWhere(
        '(user.email ILIKE :search OR user.displayName ILIKE :search)',
        { search: `%${search.trim()}%` },
      );
    }

    return query
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.email', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
  }

  findUserById(userId: string): Promise<User | null> {
    return this.users.findOne({ where: { id: userId } });
  }

  findUserByEmail(email: string): Promise<User | null> {
    return this.users.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  listRoles(): Promise<Role[]> {
    return this.roles.find({
      relations: { permissions: true },
      order: { name: 'ASC' },
    });
  }

  findRoleByCode(code: string): Promise<Role | null> {
    return this.roles.findOne({
      where: { code },
      relations: { permissions: true },
    });
  }

  listActiveDepartments(): Promise<Department[]> {
    return this.departments.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  findActiveDepartment(departmentId: string): Promise<Department | null> {
    return this.departments.findOne({
      where: { id: departmentId, isActive: true },
    });
  }

  listRoleAssignments(userId: string): Promise<UserRoleAssignment[]> {
    return this.assignments.find({
      where: { user: { id: userId } },
      relations: { role: true, department: true, grantedBy: true },
      order: { grantedAt: 'DESC' },
    });
  }

  findRoleAssignment(
    userId: string,
    assignmentId: string,
  ): Promise<UserRoleAssignment | null> {
    return this.assignments.findOne({
      where: { id: assignmentId, user: { id: userId } },
      relations: { role: true, department: true, user: true },
    });
  }

  async createUser(
    input: { id: string; email: string; displayName: string; passwordHash: string },
    actorId: string,
  ): Promise<User> {
    return this.dataSource.transaction(async (manager) => {
      const user = manager.getRepository(User).create({
        ...input,
        isActive: true,
      });
      const savedUser = await manager.getRepository(User).save(user);
      await this.writeAudit(manager, actorId, savedUser.id, 'user.created', {
        email: savedUser.email,
      });
      return savedUser;
    });
  }

  async updateUser(
    userId: string,
    changes: { email?: string; displayName?: string },
    actorId: string,
  ): Promise<User | null> {
    return this.dataSource.transaction(async (manager) => {
      const usersRepository = manager.getRepository(User);
      const user = await usersRepository.findOne({ where: { id: userId } });
      if (!user) return null;

      const changedFields: string[] = [];
      if (changes.email !== undefined) {
        user.email = changes.email.trim().toLowerCase();
        changedFields.push('email');
      }
      if (changes.displayName !== undefined) {
        user.displayName = changes.displayName.trim();
        changedFields.push('displayName');
      }

      if (changedFields.length === 0) return user;
      const savedUser = await usersRepository.save(user);
      await this.writeAudit(manager, actorId, userId, 'user.updated', {
        changedFields,
      });
      return savedUser;
    });
  }

  async setUserActive(
    userId: string,
    isActive: boolean,
    actorId: string,
  ): Promise<User | null> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
        ['user-management-system-admin-safety'],
      );

      const usersRepository = manager.getRepository(User);
      const user = await usersRepository.findOne({ where: { id: userId } });
      if (!user) return null;
      if (user.isActive === isActive) return user;

      if (!isActive) {
        const hasSystemAdminRole = (await manager
          .getRepository(UserRoleAssignment)
          .createQueryBuilder('assignment')
          .innerJoin('assignment.role', 'role')
          .where('assignment.user_id = :userId', { userId })
          .andWhere("role.code = 'system_admin'")
          .andWhere('assignment.revoked_at IS NULL')
          .andWhere('(assignment.expires_at IS NULL OR assignment.expires_at > NOW())')
          .getCount()) > 0;

        if (hasSystemAdminRole) {
          const activeAdministrators = await this.countActiveSystemAdministrators(manager);
          if (activeAdministrators <= 1) {
            const { ConflictException } = await import('@nestjs/common');
            throw new ConflictException(
              'No se puede desactivar al último superadministrador activo.',
            );
          }
        }

        user.isActive = false;
        const savedUser = await usersRepository.save(user);
        await manager
          .getRepository(AuthSession)
          .createQueryBuilder()
          .update(AuthSession)
          .set({ revokedAt: new Date() })
          .where('user_id = :userId AND revoked_at IS NULL', { userId })
          .execute();

        await this.writeAudit(manager, actorId, userId, 'user.deactivated', null);
        return savedUser;
      }

      user.isActive = true;
      const savedUser = await usersRepository.save(user);
      await this.writeAudit(manager, actorId, userId, 'user.activated', null);
      return savedUser;
    });
  }

  async grantRole(
    input: {
      userId: string;
      roleCode: string;
      departmentId: string | null;
      expiresAt: Date | null;
    },
    actorId: string,
  ): Promise<UserRoleAssignment | null> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
        ['user-management-system-admin-safety'],
      );
      const usersRepository = manager.getRepository(User);
      const rolesRepository = manager.getRepository(Role);
      const departmentsRepository = manager.getRepository(Department);
      const assignmentsRepository = manager.getRepository(UserRoleAssignment);

      const user = await usersRepository.findOne({ where: { id: input.userId } });
      const role = await rolesRepository.findOne({ where: { code: input.roleCode } });
      if (!user || !role) return null;
      if (!user.isActive) {
        throw new ConflictException('No se pueden asignar roles a una cuenta inactiva.');
      }

      let department: Department | null = null;
      if (input.departmentId) {
        department = await departmentsRepository.findOne({
          where: { id: input.departmentId, isActive: true },
        });
        if (!department) return null;
      }

      const existingQuery = assignmentsRepository
        .createQueryBuilder('assignment')
        .where('assignment.user_id = :userId', { userId: input.userId })
        .andWhere('assignment.role_id = :roleId', { roleId: role.id })
        .andWhere('assignment.revoked_at IS NULL');
      if (department) {
        existingQuery.andWhere('assignment.department_id = :departmentId', {
          departmentId: department.id,
        });
      } else {
        existingQuery.andWhere('assignment.department_id IS NULL');
      }
      const existing = await existingQuery.getOne();
      if (existing) {
        throw new ConflictException('El usuario ya tiene esa asignación sin revocar.');
      }

      const assignment = assignmentsRepository.create({
        id: randomUUID(),
        user,
        role,
        department,
        grantedBy: { id: actorId } as User,
        grantedAt: new Date(),
        expiresAt: input.expiresAt,
        revokedAt: null,
      });
      const saved = await assignmentsRepository.save(assignment);

      await this.writeAudit(manager, actorId, input.userId, 'role_assignment.granted', {
        roleCode: role.code,
        departmentId: department?.id ?? null,
        assignmentId: saved.id,
        expiresAt: input.expiresAt?.toISOString() ?? null,
      });

      return saved;
    });
  }

  async revokeRole(
    userId: string,
    assignmentId: string,
    actorId: string,
  ): Promise<UserRoleAssignment | null> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtext($1)::bigint)',
        ['user-management-system-admin-safety'],
      );

      const assignmentsRepository = manager.getRepository(UserRoleAssignment);
      const assignment = await assignmentsRepository.findOne({
        where: { id: assignmentId, user: { id: userId } },
        relations: { user: true, role: true, department: true },
      });
      if (!assignment || assignment.revokedAt) return null;

      const isActiveSystemAdmin =
        assignment.role.code === 'system_admin' &&
        assignment.user.isActive &&
        (!assignment.expiresAt || assignment.expiresAt.getTime() > Date.now());

      if (isActiveSystemAdmin) {
        const activeAdministrators = await this.countActiveSystemAdministrators(manager);
        if (activeAdministrators <= 1) {
          throw new ConflictException(
            'No se puede revocar la última asignación de superadministrador activo.',
          );
        }
      }

      assignment.revokedAt = new Date();
      const saved = await assignmentsRepository.save(assignment);
      await this.writeAudit(manager, actorId, userId, 'role_assignment.revoked', {
        roleCode: assignment.role.code,
        departmentId: assignment.department?.id ?? null,
        assignmentId: assignment.id,
      });
      return saved;
    });
  }

  private async countActiveSystemAdministrators(
    manager: EntityManager,
  ): Promise<number> {
    return manager
      .getRepository(UserRoleAssignment)
      .createQueryBuilder('assignment')
      .innerJoin('assignment.role', 'role')
      .innerJoin('assignment.user', 'user')
      .where("role.code = 'system_admin'")
      .andWhere('user.is_active = true')
      .andWhere('assignment.revoked_at IS NULL')
      .andWhere('(assignment.expires_at IS NULL OR assignment.expires_at > NOW())')
      .getCount();
  }

  private async writeAudit(
    manager: import('typeorm').EntityManager,
    actorId: string,
    targetUserId: string,
    action: string,
    metadata: Record<string, unknown> | null,
  ): Promise<void> {
    const audit = manager.getRepository(UserManagementAuditLog).create({
      id: randomUUID(),
      actor: { id: actorId } as User,
      target: { id: targetUserId } as User,
      action,
      metadata,
    });
    await manager.getRepository(UserManagementAuditLog).save(audit);
  }
}
