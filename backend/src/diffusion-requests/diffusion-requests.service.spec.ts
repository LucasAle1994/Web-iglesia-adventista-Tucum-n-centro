import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthorizationService } from '../authorization/authorization.service';
import { DiffusionRequestsRepository } from './diffusion-requests.repository';
import { DiffusionRequestsService } from './diffusion-requests.service';
import { DiffusionRequestStatus } from './enums/diffusion-request-status.enum';

describe('DiffusionRequestsService', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findActiveDepartment: ReturnType<typeof vi.fn>;
    listActiveDepartments: ReturnType<typeof vi.fn>;
    findActiveUser: ReturnType<typeof vi.fn>;
    listAssignableUsers: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    saveAttachments: ReturnType<typeof vi.fn>;
    saveUpdate: ReturnType<typeof vi.fn>;
    saveRequestAndUpdate: ReturnType<typeof vi.fn>;
  };
  let authorization: {
    hasPermissions: ReturnType<typeof vi.fn>;
    assertPermissions: ReturnType<typeof vi.fn>;
  };
  let service: DiffusionRequestsService;

  beforeEach(() => {
    repository = {
      list: vi.fn(),
      findById: vi.fn(),
      findActiveDepartment: vi.fn(),
      listActiveDepartments: vi.fn(),
      findActiveUser: vi.fn(),
      listAssignableUsers: vi.fn(),
      save: vi.fn(async (request) => request),
      saveAttachments: vi.fn(async (items) => items),
      saveUpdate: vi.fn(async (update) => ({ ...update, createdAt: new Date() })),
      saveRequestAndUpdate: vi.fn(async (request, update) => {
        await repository.saveUpdate(update);
        return request;
      }),
    };
    authorization = {
      hasPermissions: vi.fn().mockResolvedValue(false),
      assertPermissions: vi.fn().mockResolvedValue(undefined),
    };
    service = new DiffusionRequestsService(
      repository as unknown as DiffusionRequestsRepository,
      authorization as unknown as AuthorizationService,
      { upload: vi.fn(), delete: vi.fn() } as never,
    );
  });

  it('creates a request only after validating permission against the real active department', async () => {
    const department = { id: 'department-1', name: 'Ministerio Joven' };
    const saved = {
      id: 'request-1',
      department,
      createdBy: { id: 'user-1', displayName: 'Referente' },
      assignedTo: null,
      title: 'Anuncio del encuentro',
      description: 'Necesitamos anunciar el encuentro del sábado.',
      requestType: 'social_media',
      desiredDate: null,
      status: DiffusionRequestStatus.SUBMITTED,
      communicationsNotes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    repository.findActiveDepartment.mockResolvedValue(department);
    repository.findById.mockResolvedValue(saved);
    repository.save.mockResolvedValue(saved);

    const result = await service.create({
      departmentId: department.id,
      title: saved.title,
      description: saved.description,
      objective: 'Acercar a los jóvenes de la comunidad.',
      contactName: 'María Pérez',
      contactPhone: '+54 381 555 1234',
      contactEmail: 'maria@example.com',
      eventDate: '2027-01-20',
      location: 'Iglesia Tucumán Centro',
      targetAudience: 'Jóvenes y adolescentes',
      openToPublic: true,
      requestType: 'social_media' as never,
    }, 'user-1');

    expect(authorization.assertPermissions).toHaveBeenCalledWith(
      'user-1',
      ['diffusion_requests.create'],
      department.id,
    );
    expect(result.id).toBe('request-1');
    expect(result.status).toBe(DiffusionRequestStatus.SUBMITTED);
  });

  it('allows an assigned collaborator to update a valid status transition', async () => {
    const request = {
      id: 'request-2',
      department: { id: 'department-1', name: 'Música' },
      createdBy: { id: 'manager-1', displayName: 'Responsable' },
      assignedTo: { id: 'worker-1', displayName: 'Colaborador' },
      title: 'Pieza para redes',
      description: 'Descripción',
      requestType: 'social_media',
      desiredDate: null,
      status: DiffusionRequestStatus.REVIEWING,
      communicationsNotes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    repository.findById.mockResolvedValue(request);
    repository.save.mockImplementation(async (value) => value);

    const result = await service.updateStatus(
      request.id,
      DiffusionRequestStatus.IN_PROGRESS,
      'worker-1',
    );

    expect(result.status).toBe(DiffusionRequestStatus.IN_PROGRESS);
    expect(authorization.assertPermissions).toHaveBeenCalledWith(
      'worker-1',
      ['diffusion_requests.update_status'],
    );
  });


  it('records a status transition in the request history', async () => {
    const request = {
      id: 'request-history-1',
      department: { id: 'department-1', name: 'Música' },
      createdBy: { id: 'manager-1', displayName: 'Responsable' },
      assignedTo: { id: 'worker-1', displayName: 'Colaborador' },
      title: 'Pieza para redes',
      description: 'Descripción',
      requestType: 'social_media',
      desiredDate: null,
      status: DiffusionRequestStatus.REVIEWING,
      communicationsNotes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    repository.findById.mockResolvedValue(request);
    repository.save.mockImplementation(async (value) => value);

    await service.updateStatus(request.id, DiffusionRequestStatus.IN_PROGRESS, 'worker-1');

    expect(repository.saveRequestAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: DiffusionRequestStatus.IN_PROGRESS }),
      expect.objectContaining({
        type: 'status_changed',
        previousStatus: DiffusionRequestStatus.REVIEWING,
        newStatus: DiffusionRequestStatus.IN_PROGRESS,
      }),
    );
  });

  it('rejects invalid status transitions', async () => {
    repository.findById.mockResolvedValue({
      id: 'request-3',
      status: DiffusionRequestStatus.COMPLETED,
      assignedTo: { id: 'worker-1' },
      department: { id: 'department-1' },
    });

    await expect(service.updateStatus(
      'request-3',
      DiffusionRequestStatus.IN_PROGRESS,
      'worker-1',
    )).rejects.toThrow('El cambio de estado solicitado no está permitido.');
  });

  it('does not allow a collaborator to update a request assigned to someone else', async () => {
    repository.findById.mockResolvedValue({
      id: 'request-4',
      status: DiffusionRequestStatus.REVIEWING,
      assignedTo: { id: 'worker-2' },
      department: { id: 'department-1' },
    });

    await expect(service.updateStatus(
      'request-4',
      DiffusionRequestStatus.IN_PROGRESS,
      'worker-1',
    )).rejects.toThrow('Solo podés actualizar solicitudes que te fueron asignadas.');
  });
});
