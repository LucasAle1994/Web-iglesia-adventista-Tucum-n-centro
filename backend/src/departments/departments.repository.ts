import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../authorization/entities/department.entity';

@Injectable()
export class DepartmentsRepository {
  constructor(
    @InjectRepository(Department)
    private readonly departments: Repository<Department>,
  ) {}

  list(): Promise<Department[]> {
    return this.departments.find({ order: { name: 'ASC' } });
  }

  findById(id: string): Promise<Department | null> {
    return this.departments.findOne({ where: { id } });
  }

  findByCode(code: string): Promise<Department | null> {
    return this.departments.findOne({ where: { code } });
  }

  save(department: Department): Promise<Department> {
    return this.departments.save(department);
  }
}
