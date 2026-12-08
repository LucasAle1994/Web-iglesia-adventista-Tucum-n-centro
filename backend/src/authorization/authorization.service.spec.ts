import { ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationRepository } from './repositories/authorization.repository';
import { AuthorizationService } from './authorization.service';

describe('AuthorizationService', () => {
  let repository: { hasPermission: ReturnType<typeof vi.fn> };
  let service: AuthorizationService;

  beforeEach(() => {
    repository = { hasPermission: vi.fn() };
    service = new AuthorizationService(
      repository as unknown as AuthorizationRepository,
    );
  });

  it('requires every declared permission', async () => {
    repository.hasPermission
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    await expect(
      service.hasPermissions('user-1', ['activities.read', 'activities.update']),
    ).resolves.toBe(false);
  });

  it('checks permissions against the actual department supplied by the domain service', async () => {
    repository.hasPermission.mockResolvedValue(true);

    await expect(
      service.hasPermissions('user-1', ['activities.update'], 'department-1'),
    ).resolves.toBe(true);

    expect(repository.hasPermission).toHaveBeenCalledWith(
      'user-1',
      'activities.update',
      'department-1',
    );
  });

  it('denies an empty permission requirement', async () => {
    await expect(service.hasPermissions('user-1', [])).resolves.toBe(false);
    expect(repository.hasPermission).not.toHaveBeenCalled();
  });

  it('throws when the user does not have every required permission', async () => {
    repository.hasPermission.mockResolvedValue(false);

    await expect(
      service.assertPermissions('user-1', ['content.publish']),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
