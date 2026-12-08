import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AssignDiffusionRequestDto } from './dto/assign-diffusion-request.dto';
import { CreateDiffusionRequestDto } from './dto/create-diffusion-request.dto';
import { UpdateDiffusionRequestStatusDto } from './dto/update-diffusion-request-status.dto';
import { DiffusionRequestsService } from './diffusion-requests.service';

@ApiTags('solicitudes de difusión')
@ApiCookieAuth('access_token')
@Controller('admin/diffusion-requests')
@UseGuards(JwtAuthGuard)
export class DiffusionRequestsController {
  constructor(private readonly requests: DiffusionRequestsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista las solicitudes visibles para el usuario autenticado' })
  @ApiOkResponse({ description: 'Solicitudes según el alcance de sus permisos.' })
  list(@CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>) {
    return this.requests.list(actor.id);
  }

  @Get('departments')
  @ApiOperation({ summary: 'Lista departamentos en los que el usuario puede solicitar difusión' })
  listRequestableDepartments(@CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>) {
    return this.requests.listRequestableDepartments(actor.id);
  }

  @Get('assignees')
  @ApiOperation({ summary: 'Lista colaboradores habilitados para recibir solicitudes' })
  listAssignees(@CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>) {
    return this.requests.listAssignees(actor.id);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una solicitud de difusión para un departamento autorizado' })
  @ApiCreatedResponse({ description: 'Solicitud registrada.' })
  create(
    @Body() dto: CreateDiffusionRequestDto,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.requests.create(dto, actor.id);
  }

  @Get(':requestId')
  @ApiOperation({ summary: 'Consulta una solicitud dentro del alcance del usuario' })
  getOne(
    @Param('requestId', new ParseUUIDPipe()) requestId: string,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.requests.getOne(requestId, actor.id);
  }

  @Patch(':requestId/assignment')
  @ApiOperation({ summary: 'Asigna una solicitud a un colaborador de Comunicaciones' })
  assign(
    @Param('requestId', new ParseUUIDPipe()) requestId: string,
    @Body() dto: AssignDiffusionRequestDto,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.requests.assign(requestId, dto.userId, actor.id);
  }

  @Patch(':requestId/status')
  @ApiOperation({ summary: 'Actualiza el estado de una solicitud autorizada' })
  updateStatus(
    @Param('requestId', new ParseUUIDPipe()) requestId: string,
    @Body() dto: UpdateDiffusionRequestStatusDto,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.requests.updateStatus(requestId, dto.status, actor.id);
  }
}
