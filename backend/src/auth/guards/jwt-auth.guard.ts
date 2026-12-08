import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AuthSessionsRepository } from '../repositories/auth-sessions.repository';
import { readCookie } from '../security/cookie.util';

interface AccessClaims {
  sub: string;
  sid: string;
  typ: string;
}

export interface AuthenticatedRequest extends Request {
  user?: { id: string; sessionId: string };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly sessionsRepository: AuthSessionsRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = readCookie(request, 'access_token');
    if (!token) throw new UnauthorizedException('Autenticación requerida.');

    try {
      const claims = await this.jwtService.verifyAsync<AccessClaims>(token, {
        secret: this.config.getOrThrow<string>('AUTH_ACCESS_TOKEN_SECRET'),
        algorithms: ['HS256'],
        issuer: 'iglesia-comunicaciones-api',
        audience: 'iglesia-comunicaciones-web',
      });

      if (
        claims.typ !== 'access' ||
        typeof claims.sub !== 'string' ||
        typeof claims.sid !== 'string'
      ) {
        throw new Error('Invalid access token');
      }

      const sessionIsActive = await this.sessionsRepository.isActive(
        claims.sid,
        claims.sub,
      );
      if (!sessionIsActive) throw new Error('Inactive session');

      request.user = { id: claims.sub, sessionId: claims.sid };
      return true;
    } catch {
      throw new UnauthorizedException('La sesión no es válida. Iniciá sesión nuevamente.');
    }
  }
}
