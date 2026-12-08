import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { User } from '../auth/entities/user.entity';
import { AuthorizationService } from '../authorization/authorization.service';
import { CreateDiffusionRequestDto } from './dto/create-diffusion-request.dto';
import { DiffusionRequest } from './entities/diffusion-request.entity';
import { DiffusionRequestStatus } from './enums/diffusion-request-status.enum';
import { DiffusionRequestsRepository } from './diffusion-requests.repository';

@Injectable()
export class DiffusionRequestsService {
  constructor(
    private readonly repository: DiffusionRequestsRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  async list(actorId: string) {
    const requests = await this.repository.list();
    const canManageAll = await this.canManageAll(actorId);
    const canReadGlobally = await this.authorization.hasPermissions(actorId, ['diffusion_requests.read']);

    const visible: DiffusionRequest[] = [];
    for (const request of requests) {
      if (canManageAll) {
        visible.push(request);
        continue;
      }

      const assignedToActor = request.assignedTo?.id === actorId;
      const createdByActor = request.createdBy.id === actorId;
      const canReadDepartment = await this.authorization.hasPermissions(
        actorId,
        ['diffusion_requests.read'],
        request.department.id,
      );
      const canCreateForDepartment = await this.authorization.hasPermissions(
        actorId,
        ['diffusion_requests.create'],
        request.department.id,
      );

      if (
        (assignedToActor && canReadGlobally) ||
        (createdByActor && (canReadGlobally || canReadDepartment)) ||
        (canReadDepartment && canCreateForDepartment)
      ) {
        visible.push(request);
      }
    }

    return Promise.all(visible.map((request) => this.toView(request, actorId, canManageAll)));
  }

  async getOne(id: string, actorId: string) {
    const request = await this.repository.findById(id);
    if (!request) throw new NotFoundException('No se encontró la solicitud.');

    const canManageAll = await this.canManageAll(actorId);
    const canReadGlobally = await this.authorization.hasPermissions(actorId, ['diffusion_requests.read']);
    const canReadDepartment = await this.authorization.hasPermissions(
      actorId,
      ['diffusion_requests.read'],
      request.department.id,
    );
    const canCreateForDepartment = await this.authorization.hasPermissions(
      actorId,
      ['diffusion_requests.create'],
      request.department.id,
    );
    const allowed =
      canManageAll ||
      (request.assignedTo?.id === actorId && canReadGlobally) ||
      (request.createdBy.id === actorId && (canReadGlobally || canReadDepartment)) ||
      (canReadDepartment && canCreateForDepartment);

    if (!allowed) throw new NotFoundException('No se encontró la solicitud.');
    return this.toView(request, actorId, canManageAll);
  }

  async listRequestableDepartments(actorId: string) {
    const departments = await this.repository.listActiveDepartments();
    const allowed = [];
    for (const department of departments) {
      if (await this.authorization.hasPermissions(actorId, ['diffusion_requests.create'], department.id)) {
        allowed.push({ id: department.id, name: department.name });
      }
    }
    return allowed;
  }

  async listAssignees(actorId: string) {
    await this.assertCanManage(actorId);
    const users = await this.repository.listAssignableUsers();
    return users.map((user) => ({ id: user.id, displayName: user.displayName, email: user.email }));
  }

  async create(dto: CreateDiffusionRequestDto, actorId: string) {
    const department = await this.repository.findActiveDepartment(dto.departmentId);
    if (!department) throw new NotFoundException('No se encontró un departamento activo.');

    await this.authorization.assertPermissions(
      actorId,
      ['diffusion_requests.create'],
      department.id,
    );

    const request = Object.assign(new DiffusionRequest(), {
      id: randomUUID(),
      department,
      createdBy: { id: actorId } as User,
      assignedTo: null,
      title: dto.title.trim(),
      description: dto.description.trim(),
      objective: dto.objective.trim(),
      contactName: dto.contactName.trim(),
      contactPhone: dto.contactPhone.trim(),
      contactEmail: dto.contactEmail.trim().toLowerCase(),
      eventDate: dto.eventDate,
      eventTime: dto.eventTime ?? null,
      location: dto.location.trim(),
      targetAudience: dto.targetAudience.trim(),
      openToPublic: dto.openToPublic,
      publicationText: dto.publicationText?.trim() || null,
      requiredInformation: dto.requiredInformation?.trim() || null,
      requestType: dto.requestType,
      desiredDate: dto.desiredDate ?? null,
      status: DiffusionRequestStatus.SUBMITTED,
      communicationsNotes: null,
    });

    const saved = await this.repository.save(request);
    const complete = await this.repository.findById(saved.id);
    if (!complete) throw new NotFoundException('No se pudo recuperar la solicitud creada.');
    const canManageAll = await this.canManageAll(actorId);
    return this.toView(complete, actorId, canManageAll);
  }

  async assign(id: string, userId: string, actorId: string) {
    await this.assertCanManage(actorId);
    await this.authorization.assertPermissions(actorId, ['diffusion_requests.assign']);
    const request = await this.repository.findById(id);
    if (!request) throw new NotFoundException('No se encontró la solicitud.');

    const assignee = await this.repository.findActiveUser(userId);
    if (!assignee) throw new NotFoundException('No se encontró un usuario activo.');
    if ([DiffusionRequestStatus.COMPLETED, DiffusionRequestStatus.REJECTED].includes(request.status)) {
      throw new BadRequestException('No se puede asignar una solicitud cerrada.');
    }

    const canWorkOnRequests = await this.authorization.hasPermissions(
      assignee.id,
      ['diffusion_requests.update_status'],
    );
    if (!canWorkOnRequests) {
      throw new BadRequestException('El usuario seleccionado no tiene permisos para trabajar solicitudes.');
    }

    request.assignedTo = assignee;
    const saved = await this.repository.save(request);
    const complete = await this.repository.findById(saved.id);
    if (!complete) throw new NotFoundException('No se pudo recuperar la solicitud actualizada.');
    return this.toView(complete, actorId, true);
  }

  async updateStatus(id: string, status: DiffusionRequestStatus, actorId: string) {
    const request = await this.repository.findById(id);
    if (!request) throw new NotFoundException('No se encontró la solicitud.');

    await this.authorization.assertPermissions(actorId, ['diffusion_requests.update_status']);
    const canManageAll = await this.canManageAll(actorId);
    if (!canManageAll && request.assignedTo?.id !== actorId) {
      throw new ForbiddenException('Solo podés actualizar solicitudes que te fueron asignadas.');
    }

    if (!canManageAll && status === DiffusionRequestStatus.REJECTED) {
      throw new ForbiddenException('Solo Comunicaciones puede rechazar una solicitud.');
    }
    if (canManageAll && [DiffusionRequestStatus.COMPLETED, DiffusionRequestStatus.REJECTED].includes(status)) {
      await this.authorization.assertPermissions(actorId, ['diffusion_requests.close']);
    }

    this.assertTransition(request.status, status);
    request.status = status;
    const saved = await this.repository.save(request);
    const complete = await this.repository.findById(saved.id);
    if (!complete) throw new NotFoundException('No se pudo recuperar la solicitud actualizada.');
    return this.toView(complete, actorId, canManageAll);
  }

  private async canManageAll(actorId: string): Promise<boolean> {
    return this.authorization.hasPermissions(actorId, ['diffusion_requests.triage']);
  }

  private async assertCanManage(actorId: string): Promise<void> {
    await this.authorization.assertPermissions(actorId, [
      'diffusion_requests.triage',
      'diffusion_requests.assign',
    ]);
  }

  private assertTransition(current: DiffusionRequestStatus, next: DiffusionRequestStatus): void {
    if (current === next) throw new BadRequestException('La solicitud ya tiene ese estado.');

    const transitions: Record<DiffusionRequestStatus, DiffusionRequestStatus[]> = {
      [DiffusionRequestStatus.SUBMITTED]: [DiffusionRequestStatus.REVIEWING, DiffusionRequestStatus.REJECTED],
      [DiffusionRequestStatus.REVIEWING]: [
        DiffusionRequestStatus.IN_PROGRESS,
        DiffusionRequestStatus.NEEDS_INFORMATION,
        DiffusionRequestStatus.REJECTED,
      ],
      [DiffusionRequestStatus.IN_PROGRESS]: [
        DiffusionRequestStatus.NEEDS_INFORMATION,
        DiffusionRequestStatus.COMPLETED,
      ],
      [DiffusionRequestStatus.NEEDS_INFORMATION]: [
        DiffusionRequestStatus.REVIEWING,
        DiffusionRequestStatus.REJECTED,
      ],
      [DiffusionRequestStatus.COMPLETED]: [],
      [DiffusionRequestStatus.REJECTED]: [],
    };

    if (!transitions[current].includes(next)) {
      throw new BadRequestException('El cambio de estado solicitado no está permitido.');
    }
  }

  private async toView(request: DiffusionRequest, actorId: string, canManageAll: boolean) {
    const canUpdateStatus =
      (await this.authorization.hasPermissions(actorId, ['diffusion_requests.update_status'])) &&
      (canManageAll || request.assignedTo?.id === actorId);

    return {
      id: request.id,
      department: { id: request.department.id, name: request.department.name },
      title: request.title,
      description: request.description,
      objective: request.objective,
      contactName: request.contactName,
      contactPhone: request.contactPhone,
      contactEmail: request.contactEmail,
      eventDate: request.eventDate,
      eventTime: request.eventTime,
      location: request.location,
      targetAudience: request.targetAudience,
      openToPublic: request.openToPublic,
      publicationText: request.publicationText,
      requiredInformation: request.requiredInformation,
      requestType: request.requestType,
      desiredDate: request.desiredDate,
      status: request.status,
      createdBy: { id: request.createdBy.id, displayName: request.createdBy.displayName },
      assignedTo: request.assignedTo
        ? { id: request.assignedTo.id, displayName: request.assignedTo.displayName }
        : null,
      ...(canManageAll ? { communicationsNotes: request.communicationsNotes } : {}),
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
      canAssign: canManageAll,
      canUpdateStatus,
    };
  }
}
