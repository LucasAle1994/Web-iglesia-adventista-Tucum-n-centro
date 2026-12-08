import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthorizationService } from './authorization.service';
import { Department } from './entities/department.entity';
import { Permission } from './entities/permission.entity';
import { Role } from './entities/role.entity';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';
import { PermissionsGuard } from './guards/permissions.guard';
import { AuthorizationRepository } from './repositories/authorization.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([Department, Permission, Role, UserRoleAssignment]),
  ],
  providers: [AuthorizationRepository, AuthorizationService, PermissionsGuard],
  exports: [AuthorizationService, PermissionsGuard],
})
export class AuthorizationModule {}
