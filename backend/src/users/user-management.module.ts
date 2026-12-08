import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { AuthSession } from '../auth/entities/auth-session.entity';
import { User } from '../auth/entities/user.entity';
import { AuthorizationModule } from '../authorization/authorization.module';
import { Department } from '../authorization/entities/department.entity';
import { Role } from '../authorization/entities/role.entity';
import { UserRoleAssignment } from '../authorization/entities/user-role-assignment.entity';
import { UserManagementAuditLog } from './entities/user-management-audit-log.entity';
import { UserManagementController } from './user-management.controller';
import { UserManagementRepository } from './user-management.repository';
import { UserManagementService } from './user-management.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      AuthSession,
      Role,
      Department,
      UserRoleAssignment,
      UserManagementAuditLog,
    ]),
    AuthModule,
    AuthorizationModule,
  ],
  controllers: [UserManagementController],
  providers: [UserManagementRepository, UserManagementService],
})
export class UserManagementModule {}
