import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { AuthSessionsRepository } from './repositories/auth-sessions.repository';
import { UsersRepository } from './repositories/users.repository';
import { PasswordHasher } from './security/password-hasher.service';

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
const TOKEN_ISSUER = 'iglesia-comunicaciones-api';
const TOKEN_AUDIENCE = 'iglesia-comunicaciones-web';

interface TokenClaims {
  sub: string;
  sid: string;
  typ: 'access' | 'refresh';
}

interface ClientMetadata {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: SafeUser;
}

export interface SafeUser {
  id: string;
  email: string;
  displayName: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly sessionsRepository: AuthSessionsRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(
    email: string,
    password: string,
    metadata: ClientMetadata,
  ): Promise<AuthTokens> {
    const user = await this.usersRepository.findByEmail(email);
    const passwordIsValid =
      user !== null && (await this.passwordHasher.verify(user.passwordHash, password));

    if (!user || !user.isActive || !passwordIsValid) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    const sessionId = randomUUID();
    const refreshToken = await this.signToken(user.id, sessionId, 'refresh');
    const refreshTokenHash = await this.passwordHasher.hash(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000);

    await this.sessionsRepository.create(
      sessionId,
      user,
      refreshTokenHash,
      expiresAt,
      metadata.userAgent,
      metadata.ipAddress,
    );

    const accessToken = await this.signToken(user.id, sessionId, 'access');
    return { accessToken, refreshToken, user: this.toSafeUser(user) };
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const claims = await this.verifyToken(refreshToken, 'refresh');
    const session = await this.sessionsRepository.findById(claims.sid);

    if (
      !session ||
      session.user.id !== claims.sub ||
      !session.user.isActive ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException('La sesión expiró o fue revocada.');
    }

    const tokenMatches = await this.passwordHasher.verify(
      session.refreshTokenHash,
      refreshToken,
    );

    if (!tokenMatches) {
      await this.sessionsRepository.revoke(session.id);
      throw new UnauthorizedException('Se detectó la reutilización de un token.');
    }

    const nextRefreshToken = await this.signToken(claims.sub, claims.sid, 'refresh');
    const nextHash = await this.passwordHasher.hash(nextRefreshToken);
    const nextExpiresAt = new Date(Date.now() + REFRESH_TTL_SECONDS * 1000);
    const rotated = await this.sessionsRepository.rotate(
      session.id,
      session.refreshTokenHash,
      nextHash,
      nextExpiresAt,
    );

    if (!rotated) {
      throw new UnauthorizedException('La sesión cambió. Iniciá sesión nuevamente.');
    }

    const accessToken = await this.signToken(claims.sub, claims.sid, 'access');
    return {
      accessToken,
      refreshToken: nextRefreshToken,
      user: this.toSafeUser(session.user),
    };
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;

    let claims: TokenClaims;
    try {
      claims = await this.verifyToken(refreshToken, 'refresh');
    } catch {
      // Logout is idempotent: cookies are cleared even if the token is invalid.
      return;
    }

    await this.sessionsRepository.revoke(claims.sid);
  }

  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.usersRepository.findById(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('La cuenta no está disponible.');
    }
    return this.toSafeUser(user);
  }

  private async signToken(
    userId: string,
    sessionId: string,
    type: TokenClaims['typ'],
  ): Promise<string> {
    const secretKey =
      type === 'access'
        ? this.config.getOrThrow<string>('AUTH_ACCESS_TOKEN_SECRET')
        : this.config.getOrThrow<string>('AUTH_REFRESH_TOKEN_SECRET');

    return this.jwtService.signAsync(
      { sub: userId, sid: sessionId, typ: type },
      {
        secret: secretKey,
        algorithm: 'HS256',
        expiresIn: type === 'access' ? ACCESS_TTL_SECONDS : REFRESH_TTL_SECONDS,
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      },
    );
  }

  private async verifyToken(
    token: string,
    expectedType: TokenClaims['typ'],
  ): Promise<TokenClaims> {
    try {
      const secretKey =
        expectedType === 'access'
          ? this.config.getOrThrow<string>('AUTH_ACCESS_TOKEN_SECRET')
          : this.config.getOrThrow<string>('AUTH_REFRESH_TOKEN_SECRET');

      const claims = await this.jwtService.verifyAsync<TokenClaims>(token, {
        secret: secretKey,
        algorithms: ['HS256'],
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      });

      if (
        claims.typ !== expectedType ||
        typeof claims.sub !== 'string' ||
        typeof claims.sid !== 'string'
      ) {
        throw new Error('Invalid token claims');
      }
      return claims;
    } catch {
      throw new UnauthorizedException('Token inválido o vencido.');
    }
  }

  private toSafeUser(user: {
    id: string;
    email: string;
    displayName: string;
  }): SafeUser {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
    };
  }
}
