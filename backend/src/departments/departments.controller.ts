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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RequirePermissions } from '../authorization/decorators/require-permissions.decorator';
import { PermissionsGuard } from '../authorization/guards/permissions.guard';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentsService } from './departments.service';

@ApiTags('departamentos')
@ApiCookieAuth('access_token')
@Controller('admin/department-directory')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DepartmentsController {
  constructor(private readonly departments: DepartmentsService) {}

  @Get()
  @RequirePermissions('departments.read')
  @ApiOperation({ summary: 'Lista el directorio interno de departamentos' })
  @ApiOkResponse({ description: 'Departamentos para uso interno de Comunicaciones.' })
  list() {
    return this.departments.list();
  }

  @Post()
  @RequirePermissions('departments.create')
  @ApiOperation({ summary: 'Registra un departamento en el directorio interno' })
  @ApiCreatedResponse({ description: 'Departamento creado.' })
  create(@Body() dto: CreateDepartmentDto) {
    return this.departments.create(dto);
  }

  @Patch(':departmentId')
  @RequirePermissions('departments.update')
  @ApiOperation({ summary: 'Actualiza la ficha interna de un departamento' })
  @ApiOkResponse({ description: 'Departamento actualizado.' })
  update(
    @Param('departmentId', new ParseUUIDPipe()) departmentId: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    return this.departments.update(departmentId, dto);
  }
}
