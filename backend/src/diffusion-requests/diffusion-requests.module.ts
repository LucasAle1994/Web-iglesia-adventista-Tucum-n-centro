import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { User } from '../auth/entities/user.entity';
import { AuthorizationModule } from '../authorization/authorization.module';
import { Department } from '../authorization/entities/department.entity';
import { UserRoleAssignment } from '../authorization/entities/user-role-assignment.entity';
import { DiffusionRequest } from './entities/diffusion-request.entity';
import { DiffusionRequestAttachment } from './entities/diffusion-request-attachment.entity';
import { DiffusionRequestUpdate } from './entities/diffusion-request-update.entity';
import { CloudinaryStorageService } from '../storage/cloudinary-storage.service';
import { DiffusionRequestsController } from './diffusion-requests.controller';
import { DiffusionRequestsRepository } from './diffusion-requests.repository';
import { DiffusionRequestsService } from './diffusion-requests.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DiffusionRequest, DiffusionRequestAttachment, DiffusionRequestUpdate, Department, User, UserRoleAssignment]),
    AuthModule,
    AuthorizationModule,
  ],
  controllers: [DiffusionRequestsController],
  providers: [DiffusionRequestsRepository, DiffusionRequestsService, CloudinaryStorageService],
})
export class DiffusionRequestsModule {}
