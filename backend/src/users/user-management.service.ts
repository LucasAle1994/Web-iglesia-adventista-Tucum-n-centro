import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthorizationService } from '../authorization/authorization.service';
import { RoleScopeType } from '../authorization/enums/role-scope-type.enum';
import { PasswordHasher } from '../auth/security/password-hasher.service';
import { CreateManagedUserDto } from './dto/create-managed-user.dto';
import { GrantRoleDto } from './dto/grant-role.dto';
import { UpdateManagedUserDto } from './dto/update-managed-user.dto';
import { UserManagementRepository } from './user-management.repository';

@Injectable()
export class UserManagementService {
  constructor(
    private readonly repository: UserManagementRepository,
    private readonly authorization: AuthorizationService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async listUsers(page: number, pageSize: number, search?: string) {
    const [users, total] = await this.repository.listUsers(page, pageSize, search);
    return {
      data: users.map((user) => this.toSafeUser(user)),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async listRoles() {
    const roles = await this.repository.listRoles();
    return roles.map((role) => ({
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      scopeType: role.scopeType,
      isSystem: role.isSystem,
      permissions: (role.permissions ?? []).map((permission) => permission.code).sort(),
    }));
  }

  async listDepartments() {
    const departments = await this.repository.listActiveDepartments();
    return departments.map((department) => ({
      id: department.id,
      code: department.code,
      name: department.name,
      description: department.description,
    }));
  }

  async listRoleAssignments(userId: string) {
    await this.ensureUserExists(userId);
    const assignments = await this.repository.listRoleAssignments(userId);
    return assignments.map((assignment) => this.toSafeAssignment(assignment));
  }

  async createUser(dto: CreateManagedUserDto, actorId: string) {
    const email = dto.email.trim().toLowerCase();
    if (await this.repository.findUserByEmail(email)) {
      throw new ConflictException('Ya existe una cuenta con ese correo electrónico.');
    }

    const passwordHash = await this.passwordHasher.hash(dto.initialPassword);
    try {
      const user = await this.repository.createUser(
        {
          id: randomUUID(),
          email,
          displayName: dto.displayName.trim(),
          passwordHash,
        },
        actorId,
      );
      return this.toSafeUser(user);
    } catch (error: unknown) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Ya existe una cuenta con ese correo electrónico.');
      }
      throw error;
    }
  }

  async updateUser(userId: string, dto: UpdateManagedUserDto, actorId: string) {
    if (dto.email === undefined && dto.displayName === undefined) {
      throw new BadRequestException('Indicá al menos un campo para actualizar.');
    }

    const changes = {
      ...(dto.email !== undefined ? { email: dto.email.trim().toLowerCase() } : {}),
      ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
    };

    try {
      const user = await this.repository.updateUser(userId, changes, actorId);
      if (!user) throw new NotFoundException('No se encontró el usuario.');
      return this.toSafeUser(user);
    } catch (error: unknown) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Ya existe una cuenta con ese correo electrónico.');
      }
      throw error;
    }
  }

  async deactivateUser(userId: string, actorId: string) {
    if (userId === actorId) {
      throw new ForbiddenException('No podés desactivar tu propia cuenta.');
    }
    const user = await this.repository.setUserActive(userId, false, actorId);
    if (!user) throw new NotFoundException('No se encontró el usuario.');
    return this.toSafeUser(user);
  }

  async activateUser(userId: string, actorId: string) {
    const user = await this.repository.setUserActive(userId, true, actorId);
    if (!user) throw new NotFoundException('No se encontró el usuario.');
    return this.toSafeUser(user);
  }

  async grantRole(userId: string, dto: GrantRoleDto, actorId: string) {
    const user = await this.ensureUserExists(userId);
    if (!user.isActive) {
      throw new ConflictException('No se pueden asignar roles a una cuenta inactiva.');
    }

    const role = await this.repository.findRoleByCode(dto.roleCode);
    if (!role) throw new NotFoundException('No se encontró el rol solicitado.');

    const departmentId = dto.departmentId?.trim() || undefined;
    const requiresDepartment =
      role.scopeType === RoleScopeType.DEPARTMENT && !departmentId;
    const forbidsDepartment =
      role.scopeType === RoleScopeType.GLOBAL && Boolean(departmentId);

    if (requiresDepartment) {
      throw new BadRequestException('Este rol requiere un departamento.');
    }
    if (forbidsDepartment) {
      throw new BadRequestException('Este rol solo admite asignaciones globales.');
    }

    if (departmentId) {
      const department = await this.repository.findActiveDepartment(departmentId);
      if (!department) throw new NotFoundException('No se encontró un departamento activo.');
      await this.authorization.assertPermissions(
        actorId,
        ['users.assign_department_roles'],
        departmentId,
      );
    } else {
      await this.authorization.assertPermissions(actorId, ['users.assign_global_roles']);
    }

    let expiresAt: Date | null = null;
    if (dto.expiresAt) {
      expiresAt = new Date(dto.expiresAt);
      if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
        throw new BadRequestException('La fecha de vencimiento debe ser futura.');
      }
    }

    try {
      const assignment = await this.repository.grantRole(
        {
          userId,
          roleCode: role.code,
          departmentId: departmentId ?? null,
          expiresAt,
        },
        actorId,
      );
      if (!assignment) throw new NotFoundException('No se encontró el usuario, rol o departamento.');
      return this.toSafeAssignment(assignment);
    } catch (error: unknown) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('El usuario ya tiene esa asignación sin revocar.');
      }
      throw error;
    }
  }

  async revokeRole(userId: string, assignmentId: string, actorId: string) {
    const assignment = await this.repository.findRoleAssignment(userId, assignmentId);
    if (!assignment) throw new NotFoundException('No se encontró la asignación solicitada.');
    if (assignment.revokedAt) {
      throw new ConflictException('La asignación ya fue revocada.');
    }

    if (assignment.department) {
      await this.authorization.assertPermissions(
        actorId,
        ['users.assign_department_roles'],
        assignment.department.id,
      );
    } else {
      await this.authorization.assertPermissions(actorId, ['users.assign_global_roles']);
    }

    const revoked = await this.repository.revokeRole(userId, assignmentId, actorId);
    if (!revoked) throw new NotFoundException('La asignación ya no está disponible.');
    return this.toSafeAssignment(revoked);
  }

  private async ensureUserExists(userId: string) {
    const user = await this.repository.findUserById(userId);
    if (!user) throw new NotFoundException('No se encontró el usuario.');
    return user;
  }

  private toSafeUser(user: {
    id: string;
    email: string;
    displayName: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private toSafeAssignment(assignment: {
    id: string;
    role: { code: string; name: string; scopeType: string };
    department: { id: string; code: string; name: string } | null;
    grantedBy: { id: string; displayName: string } | null;
    grantedAt: Date;
    expiresAt: Date | null;
    revokedAt: Date | null;
  }) {
    return {
      id: assignment.id,
      role: {
        code: assignment.role.code,
        name: assignment.role.name,
        scopeType: assignment.role.scopeType,
      },
      department: assignment.department
        ? {
            id: assignment.department.id,
            code: assignment.department.code,
            name: assignment.department.name,
          }
        : null,
      grantedBy: assignment.grantedBy
        ? {
            id: assignment.grantedBy.id,
            displayName: assignment.grantedBy.displayName,
          }
        : null,
      grantedAt: assignment.grantedAt,
      expiresAt: assignment.expiresAt,
      revokedAt: assignment.revokedAt,
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    const candidate = error as {
      code?: unknown;
      driverError?: { code?: unknown };
    };
    return candidate.code === '23505' || candidate.driverError?.code === '23505';
  }
}
