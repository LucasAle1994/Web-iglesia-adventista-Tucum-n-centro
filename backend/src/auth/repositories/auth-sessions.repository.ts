import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthSession } from '../entities/auth-session.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class AuthSessionsRepository {
  constructor(
    @InjectRepository(AuthSession)
    private readonly repository: Repository<AuthSession>,
  ) {}

  create(
    id: string,
    user: User,
    refreshTokenHash: string,
    expiresAt: Date,
    userAgent: string | null,
    ipAddress: string | null,
  ): Promise<AuthSession> {
    const session = this.repository.create({
      id,
      user,
      refreshTokenHash,
      expiresAt,
      userAgent,
      ipAddress,
      lastUsedAt: new Date(),
      revokedAt: null,
    });
    return this.repository.save(session);
  }

  findById(id: string): Promise<AuthSession | null> {
    return this.repository.findOne({ where: { id }, relations: { user: true } });
  }

  async isActive(id: string, userId: string): Promise<boolean> {
    const count = await this.repository
      .createQueryBuilder('session')
      .innerJoin('session.user', 'user')
      .where('session.id = :id', { id })
      .andWhere('session.user_id = :userId', { userId })
      .andWhere('user.is_active = true')
      .andWhere('session.revoked_at IS NULL')
      .andWhere('session.expires_at > NOW()')
      .getCount();
    return count > 0;
  }

  async rotate(
    id: string,
    expectedHash: string,
    nextHash: string,
    expiresAt: Date,
  ): Promise<boolean> {
    const result = await this.repository
      .createQueryBuilder()
      .update(AuthSession)
      .set({ refreshTokenHash: nextHash, expiresAt, lastUsedAt: new Date() })
      .where(
        'id = :id AND refresh_token_hash = :expectedHash AND revoked_at IS NULL AND expires_at > NOW()',
        { id, expectedHash },
      )
      .execute();
    return result.affected === 1;
  }

  async revoke(id: string): Promise<void> {
    await this.repository
      .createQueryBuilder()
      .update(AuthSession)
      .set({ revokedAt: new Date() })
      .where('id = :id AND revoked_at IS NULL', { id })
      .execute();
  }
}
