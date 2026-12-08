import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthSession } from './entities/auth-session.entity';
import { User } from './entities/user.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AuthSessionsRepository } from './repositories/auth-sessions.repository';
import { UsersRepository } from './repositories/users.repository';
import { PasswordHasher } from './security/password-hasher.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, AuthSession]),
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthSessionsRepository,
    UsersRepository,
    PasswordHasher,
    JwtAuthGuard,
  ],
  exports: [
    JwtAuthGuard,
    JwtModule,
    AuthSessionsRepository,
    UsersRepository,
    PasswordHasher,
  ],
})
export class AuthModule {}
