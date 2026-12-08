import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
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
import { RequirePermissions } from '../authorization/decorators/require-permissions.decorator';
import { PermissionsGuard } from '../authorization/guards/permissions.guard';
import { CreateManagedUserDto } from './dto/create-managed-user.dto';
import { GrantRoleDto } from './dto/grant-role.dto';
import { UpdateManagedUserDto } from './dto/update-managed-user.dto';
import { UsersQueryDto } from './dto/users-query.dto';
import { UserManagementService } from './user-management.service';

@ApiTags('administración')
@ApiCookieAuth('access_token')
@Controller('admin')
@UseGuards(JwtAuthGuard)
export class UserManagementController {
  constructor(private readonly userManagement: UserManagementService) {}

  @Get('users')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Lista usuarios con paginación y búsqueda' })
  @ApiOkResponse({ description: 'Listado de cuentas sin datos de autenticación.' })
  listUsers(@Query() query: UsersQueryDto) {
    return this.userManagement.listUsers(query.page, query.pageSize, query.search);
  }

  @Post('users')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.create')
  @ApiOperation({ summary: 'Crea una cuenta administrativa o de colaborador' })
  @ApiCreatedResponse({ description: 'Cuenta creada. La contraseña inicial nunca se devuelve.' })
  createUser(
    @Body() dto: CreateManagedUserDto,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.userManagement.createUser(dto, actor.id);
  }

  @Patch('users/:userId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Actualiza correo o nombre de una cuenta' })
  @ApiOkResponse({ description: 'Cuenta actualizada.' })
  updateUser(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() dto: UpdateManagedUserDto,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.userManagement.updateUser(userId, dto, actor.id);
  }

  @Post('users/:userId/deactivate')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.deactivate')
  @ApiOperation({ summary: 'Desactiva una cuenta y revoca sus sesiones' })
  @ApiOkResponse({ description: 'Cuenta desactivada.' })
  deactivateUser(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.userManagement.deactivateUser(userId, actor.id);
  }

  @Post('users/:userId/activate')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Reactiva una cuenta desactivada' })
  @ApiOkResponse({ description: 'Cuenta reactivada. Las sesiones anteriores no se restauran.' })
  activateUser(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.userManagement.activateUser(userId, actor.id);
  }

  @Get('roles')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Lista los roles del sistema y sus permisos' })
  listRoles() {
    return this.userManagement.listRoles();
  }

  @Get('departments')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('departments.read')
  @ApiOperation({ summary: 'Lista departamentos activos disponibles' })
  listDepartments() {
    return this.userManagement.listDepartments();
  }

  @Get('users/:userId/roles')
  @UseGuards(PermissionsGuard)
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Lista las asignaciones de roles de un usuario' })
  listRoleAssignments(@Param('userId', new ParseUUIDPipe()) userId: string) {
    return this.userManagement.listRoleAssignments(userId);
  }

  @Post('users/:userId/roles')
  @ApiOperation({ summary: 'Asigna un rol global o departamental según su alcance' })
  @ApiCreatedResponse({ description: 'Asignación creada y registrada en auditoría.' })
  grantRole(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Body() dto: GrantRoleDto,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.userManagement.grantRole(userId, dto, actor.id);
  }

  @Delete('users/:userId/roles/:assignmentId')
  @ApiOperation({ summary: 'Revoca una asignación de rol sin borrar su historial' })
  @ApiOkResponse({ description: 'Asignación revocada y registrada en auditoría.' })
  revokeRole(
    @Param('userId', new ParseUUIDPipe()) userId: string,
    @Param('assignmentId', new ParseUUIDPipe()) assignmentId: string,
    @CurrentUser() actor: NonNullable<AuthenticatedRequest['user']>,
  ) {
    return this.userManagement.revokeRole(userId, assignmentId, actor.id);
  }
}
