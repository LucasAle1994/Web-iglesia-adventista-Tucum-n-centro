import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { UserRoleAssignment } from '../entities/user-role-assignment.entity';
import { AuthorizationRepository } from './authorization.repository';

describe('AuthorizationRepository', () => {
  let query: {
    innerJoin: ReturnType<typeof vi.fn>;
    where: ReturnType<typeof vi.fn>;
    andWhere: ReturnType<typeof vi.fn>;
    getCount: ReturnType<typeof vi.fn>;
  };
  let repository: AuthorizationRepository;

  beforeEach(() => {
    query = {
      innerJoin: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getCount: vi.fn().mockResolvedValue(1),
    };

    const typeOrmRepository = {
      createQueryBuilder: vi.fn().mockReturnValue(query),
    } as unknown as Repository<UserRoleAssignment>;

    repository = new AuthorizationRepository(typeOrmRepository);
  });

  it('limits global permission checks to global assignments', async () => {
    await expect(
      repository.hasPermission('user-1', 'departments.read'),
    ).resolves.toBe(true);

    expect(query.andWhere).toHaveBeenCalledWith(
      'assignment.department_id IS NULL',
    );
  });

  it('accepts global or matching-department assignments for a resource', async () => {
    await expect(
      repository.hasPermission('user-1', 'activities.update', 'department-1'),
    ).resolves.toBe(true);

    expect(query.andWhere).toHaveBeenCalledWith(
      '(assignment.department_id IS NULL OR assignment.department_id = :departmentId)',
      { departmentId: 'department-1' },
    );
  });

  it('checks active users, non-revoked assignments, expiration and valid role scope', async () => {
    await repository.hasPermission('user-1', 'activities.read', 'department-1');

    expect(query.andWhere).toHaveBeenCalledWith('user.is_active = true');
    expect(query.andWhere).toHaveBeenCalledWith('assignment.revoked_at IS NULL');
    expect(query.andWhere).toHaveBeenCalledWith(
      '(assignment.expires_at IS NULL OR assignment.expires_at > :now)',
      expect.objectContaining({ now: expect.any(Date) }),
    );
    expect(query.andWhere).toHaveBeenCalledWith(expect.stringContaining("role.scope_type = 'department'"));
  });

  it('denies when no matching assignment exists', async () => {
    query.getCount.mockResolvedValue(0);

    await expect(
      repository.hasPermission('user-1', 'activities.delete', 'department-2'),
    ).resolves.toBe(false);
  });
});
