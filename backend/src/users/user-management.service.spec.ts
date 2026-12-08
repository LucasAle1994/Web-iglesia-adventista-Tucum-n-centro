import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationService } from '../authorization/authorization.service';
import { PasswordHasher } from '../auth/security/password-hasher.service';
import { UserManagementRepository } from './user-management.repository';
import { UserManagementService } from './user-management.service';

describe('UserManagementService', () => {
  let repository: {
    listUsers: ReturnType<typeof vi.fn>;
    listRoles: ReturnType<typeof vi.fn>;
    listActiveDepartments: ReturnType<typeof vi.fn>;
    listRoleAssignments: ReturnType<typeof vi.fn>;
    findUserById: ReturnType<typeof vi.fn>;
    findUserByEmail: ReturnType<typeof vi.fn>;
    findRoleByCode: ReturnType<typeof vi.fn>;
    findActiveDepartment: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    setUserActive: ReturnType<typeof vi.fn>;
    grantRole: ReturnType<typeof vi.fn>;
    findRoleAssignment: ReturnType<typeof vi.fn>;
    revokeRole: ReturnType<typeof vi.fn>;
  };
  let authorization: { assertPermissions: ReturnType<typeof vi.fn> };
  let passwordHasher: { hash: ReturnType<typeof vi.fn> };
  let service: UserManagementService;

  beforeEach(() => {
    repository = {
      listUsers: vi.fn(),
      listRoles: vi.fn(),
      listActiveDepartments: vi.fn(),
      listRoleAssignments: vi.fn(),
      findUserById: vi.fn(),
      findUserByEmail: vi.fn(),
      findRoleByCode: vi.fn(),
      findActiveDepartment: vi.fn(),
      createUser: vi.fn(),
      updateUser: vi.fn(),
      setUserActive: vi.fn(),
      grantRole: vi.fn(),
      findRoleAssignment: vi.fn(),
      revokeRole: vi.fn(),
    };
    authorization = { assertPermissions: vi.fn().mockResolvedValue(undefined) };
    passwordHasher = { hash: vi.fn().mockResolvedValue('secure-hash') };
    service = new UserManagementService(
      repository as unknown as UserManagementRepository,
      authorization as unknown as AuthorizationService,
      passwordHasher as unknown as PasswordHasher,
    );
  });

  it('returns only safe user fields from a paginated listing', async () => {
    repository.listUsers.mockResolvedValue([
      [{
        id: 'user-1',
        email: 'persona@dominio.com',
        displayName: 'Persona',
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        passwordHash: 'must-not-leak',
      }],
      1,
    ]);

    const result = await service.listUsers(1, 20);

    expect(result.pagination.total).toBe(1);
    expect(result.data[0]).not.toHaveProperty('passwordHash');
    expect(result.data[0].email).toBe('persona@dominio.com');
  });

  it('hashes the initial password and creates a normalized account', async () => {
    repository.findUserByEmail.mockResolvedValue(null);
    repository.createUser.mockResolvedValue({
      id: 'user-2',
      email: 'persona@dominio.com',
      displayName: 'Persona',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.createUser(
      {
        email: ' Persona@Dominio.com ',
        displayName: ' Persona ',
        initialPassword: 'una-clave-inicial-larga',
      },
      'admin-1',
    );

    expect(passwordHasher.hash).toHaveBeenCalledWith('una-clave-inicial-larga');
    expect(repository.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'persona@dominio.com',
        displayName: 'Persona',
        passwordHash: 'secure-hash',
      }),
      'admin-1',
    );
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('requires department assignment permission for a department-scoped role', async () => {
    repository.findUserById.mockResolvedValue({
      id: 'user-2',
      isActive: true,
    });
    repository.findRoleByCode.mockResolvedValue({
      id: 'role-1',
      code: 'department_manager',
      scopeType: 'department',
    });
    repository.findActiveDepartment.mockResolvedValue({
      id: 'department-1',
      isActive: true,
    });
    repository.grantRole.mockResolvedValue({
      id: 'assignment-1',
      role: { code: 'department_manager', name: 'Responsable', scopeType: 'department' },
      department: { id: 'department-1', code: 'dept-1', name: 'Departamento' },
      grantedBy: null,
      grantedAt: new Date(),
      expiresAt: null,
      revokedAt: null,
    });

    await service.grantRole(
      'user-2',
      { roleCode: 'department_manager', departmentId: 'department-1' },
      'admin-1',
    );

    expect(authorization.assertPermissions).toHaveBeenCalledWith(
      'admin-1',
      ['users.assign_department_roles'],
      'department-1',
    );
  });

  it('rejects a department-scoped role without a department', async () => {
    repository.findUserById.mockResolvedValue({ id: 'user-2', isActive: true });
    repository.findRoleByCode.mockResolvedValue({
      id: 'role-1',
      code: 'department_manager',
      scopeType: 'department',
    });

    await expect(
      service.grantRole(
        'user-2',
        { roleCode: 'department_manager' },
        'admin-1',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(authorization.assertPermissions).not.toHaveBeenCalled();
  });

  it('uses global assignment permission when granting a global role', async () => {
    repository.findUserById.mockResolvedValue({ id: 'user-2', isActive: true });
    repository.findRoleByCode.mockResolvedValue({
      id: 'role-1',
      code: 'communications_admin',
      scopeType: 'global',
    });
    repository.grantRole.mockResolvedValue({
      id: 'assignment-2',
      role: { code: 'communications_admin', name: 'Administrador', scopeType: 'global' },
      department: null,
      grantedBy: null,
      grantedAt: new Date(),
      expiresAt: null,
      revokedAt: null,
    });

    await service.grantRole(
      'user-2',
      { roleCode: 'communications_admin' },
      'admin-1',
    );

    expect(authorization.assertPermissions).toHaveBeenCalledWith(
      'admin-1',
      ['users.assign_global_roles'],
    );
  });

  it('prevents an administrator from deactivating their own account', async () => {
    await expect(service.deactivateUser('admin-1', 'admin-1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repository.setUserActive).not.toHaveBeenCalled();
  });

  it('checks department permission against the assignment department before revocation', async () => {
    repository.findRoleAssignment.mockResolvedValue({
      id: 'assignment-1',
      revokedAt: null,
      department: { id: 'department-1' },
      role: { code: 'department_manager' },
    });
    repository.revokeRole.mockResolvedValue({
      id: 'assignment-1',
      role: { code: 'department_manager', name: 'Responsable', scopeType: 'department' },
      department: { id: 'department-1', code: 'dept-1', name: 'Departamento' },
      grantedBy: null,
      grantedAt: new Date(),
      expiresAt: null,
      revokedAt: new Date(),
    });

    await service.revokeRole('user-2', 'assignment-1', 'admin-1');

    expect(authorization.assertPermissions).toHaveBeenCalledWith(
      'admin-1',
      ['users.assign_department_roles'],
      'department-1',
    );
  });
});
