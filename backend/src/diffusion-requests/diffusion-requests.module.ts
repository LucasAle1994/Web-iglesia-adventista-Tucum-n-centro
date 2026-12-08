import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { User } from '../auth/entities/user.entity';
import { AuthorizationModule } from '../authorization/authorization.module';
import { Department } from '../authorization/entities/department.entity';
import { UserRoleAssignment } from '../authorization/entities/user-role-assignment.entity';
import { DiffusionRequest } from './entities/diffusion-request.entity';
import { DiffusionRequestsController } from './diffusion-requests.controller';
import { DiffusionRequestsRepository } from './diffusion-requests.repository';
import { DiffusionRequestsService } from './diffusion-requests.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DiffusionRequest, Department, User, UserRoleAssignment]),
    AuthModule,
    AuthorizationModule,
  ],
  controllers: [DiffusionRequestsController],
  providers: [DiffusionRequestsRepository, DiffusionRequestsService],
})
export class DiffusionRequestsModule {}
