import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DepartmentsService } from './departments.service';
import { DepartmentsRepository } from './departments.repository';

describe('DepartmentsService', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findByCode: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let service: DepartmentsService;

  beforeEach(() => {
    repository = {
      list: vi.fn(),
      findById: vi.fn(),
      findByCode: vi.fn().mockResolvedValue(null),
      save: vi.fn((department) => Promise.resolve(department)),
    };
    service = new DepartmentsService(repository as unknown as DepartmentsRepository);
  });

  it('creates an active department and generates a normalized unique code', async () => {
    const result = await service.create({ name: 'Ministerio de Música' });
    expect(result.code).toBe('ministerio-de-musica');
    expect(result.name).toBe('Ministerio de Música');
    expect(result.isActive).toBe(true);
    expect(repository.save).toHaveBeenCalledOnce();
  });

  it('adds a suffix when the generated code already exists', async () => {
    repository.findByCode.mockImplementation(async (code: string) =>
      code === 'jóvenes' || code === 'jovenes' ? { id: 'existing' } : null,
    );
    const result = await service.create({ name: 'Jóvenes' });
    expect(result.code).toBe('jovenes-2');
  });

  it('updates only supplied fields', async () => {
    repository.findById.mockResolvedValue({
      id: 'department-id',
      name: 'Anterior',
      description: null,
      responsibleName: null,
      contactEmail: null,
      contactPhone: null,
      internalNotes: null,
      isActive: true,
    });
    const result = await service.update('department-id', {
      responsibleName: 'Responsable',
      isActive: false,
    });
    expect(result.name).toBe('Anterior');
    expect(result.responsibleName).toBe('Responsable');
    expect(result.isActive).toBe(false);
  });

  it('rejects updates for unknown departments', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(service.update('missing', { name: 'Nuevo' })).rejects.toThrow();
  });
});
