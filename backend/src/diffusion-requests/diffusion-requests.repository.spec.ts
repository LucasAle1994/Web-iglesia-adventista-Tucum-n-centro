import { describe, expect, it, vi } from 'vitest';
import type { DataSource, Repository } from 'typeorm';
import { User } from '../auth/entities/user.entity';
import { Department } from '../authorization/entities/department.entity';
import { UserRoleAssignment } from '../authorization/entities/user-role-assignment.entity';
import { DiffusionRequest } from './entities/diffusion-request.entity';
import { DiffusionRequestAttachment } from './entities/diffusion-request-attachment.entity';
import { DiffusionRequestUpdate } from './entities/diffusion-request-update.entity';
import { DiffusionRequestsRepository } from './diffusion-requests.repository';

describe('DiffusionRequestsRepository', () => {
  it('saves a request and its history in the same database transaction', async () => {
    const request = { id: 'request-1' } as DiffusionRequest;
    const update = { id: 'update-1', request } as DiffusionRequestUpdate;
    const saveRequest = vi.fn().mockResolvedValue(request);
    const saveUpdate = vi.fn().mockResolvedValue(update);
    const manager = {
      getRepository: vi.fn((entity: unknown) => ({
        save: entity === DiffusionRequest ? saveRequest : saveUpdate,
      })),
    };
    const transaction = vi.fn(async (callback: (value: unknown) => Promise<DiffusionRequest>) => callback(manager));
    const dataSource = { transaction } as unknown as DataSource;
    const repository = new DiffusionRequestsRepository(
      {} as Repository<DiffusionRequest>,
      {} as Repository<Department>,
      {} as Repository<User>,
      {} as Repository<UserRoleAssignment>,
      {} as Repository<DiffusionRequestAttachment>,
      {} as Repository<DiffusionRequestUpdate>,
      dataSource,
    );

    await expect(repository.saveRequestAndUpdate(request, update)).resolves.toBe(request);

    expect(transaction).toHaveBeenCalledOnce();
    expect(saveRequest).toHaveBeenCalledWith(request);
    expect(saveUpdate).toHaveBeenCalledWith(expect.objectContaining({ request }));
  });

  it('propagates history persistence failures so the transaction can roll back', async () => {
    const request = { id: 'request-2' } as DiffusionRequest;
    const update = { id: 'update-2', request } as DiffusionRequestUpdate;
    const saveRequest = vi.fn().mockResolvedValue(request);
    const saveUpdate = vi.fn().mockRejectedValue(new Error('history write failed'));
    const manager = {
      getRepository: vi.fn((entity: unknown) => ({
        save: entity === DiffusionRequest ? saveRequest : saveUpdate,
      })),
    };
    const transaction = vi.fn(async (callback: (value: unknown) => Promise<DiffusionRequest>) => callback(manager));
    const repository = new DiffusionRequestsRepository(
      {} as Repository<DiffusionRequest>,
      {} as Repository<Department>,
      {} as Repository<User>,
      {} as Repository<UserRoleAssignment>,
      {} as Repository<DiffusionRequestAttachment>,
      {} as Repository<DiffusionRequestUpdate>,
      { transaction } as unknown as DataSource,
    );

    await expect(repository.saveRequestAndUpdate(request, update)).rejects.toThrow('history write failed');
    expect(saveRequest).toHaveBeenCalledOnce();
    expect(saveUpdate).toHaveBeenCalledOnce();
  });
});
