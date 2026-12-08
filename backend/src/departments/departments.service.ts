import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Department } from '../authorization/entities/department.entity';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentsRepository } from './departments.repository';

@Injectable()
export class DepartmentsService {
  constructor(private readonly repository: DepartmentsRepository) {}

  list() {
    return this.repository.list();
  }

  async create(dto: CreateDepartmentDto) {
    const name = dto.name.trim();
    const code = await this.generateUniqueCode(name);
    const department = Object.assign(new Department(), {
      id: randomUUID(),
      code,
      name,
      description: dto.description?.trim() || null,
      responsibleName: dto.responsibleName?.trim() || null,
      contactEmail: dto.contactEmail?.trim().toLowerCase() || null,
      contactPhone: dto.contactPhone?.trim() || null,
      internalNotes: dto.internalNotes?.trim() || null,
      isActive: true,
    });
    return this.repository.save(department);
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    const department = await this.repository.findById(id);
    if (!department) throw new NotFoundException('No se encontró el departamento.');

    if (dto.name !== undefined) department.name = dto.name.trim();
    if (dto.description !== undefined) department.description = dto.description.trim() || null;
    if (dto.responsibleName !== undefined) department.responsibleName = dto.responsibleName.trim() || null;
    if (dto.contactEmail !== undefined) department.contactEmail = dto.contactEmail.trim().toLowerCase() || null;
    if (dto.contactPhone !== undefined) department.contactPhone = dto.contactPhone.trim() || null;
    if (dto.internalNotes !== undefined) department.internalNotes = dto.internalNotes.trim() || null;
    if (dto.isActive !== undefined) department.isActive = dto.isActive;

    return this.repository.save(department);
  }

  private async generateUniqueCode(name: string): Promise<string> {
    const base = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'departamento';

    let code = base;
    let suffix = 2;
    while (await this.repository.findByCode(code)) {
      code = `${base.slice(0, 48 - String(suffix).length - 1)}-${suffix}`;
      suffix += 1;
    }
    return code;
  }
}
