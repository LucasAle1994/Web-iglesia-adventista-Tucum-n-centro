import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'auth_sessions' })
@Index('IDX_auth_sessions_user_id', ['user'])
@Index('IDX_auth_sessions_expires_at', ['expiresAt'])
export class AuthSession {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_auth_sessions_user_id' })
  @ApiProperty({ description: 'User.' })
  user!: User;

  @Column({ name: 'refresh_token_hash', type: 'text' })
  @ApiHideProperty()
  refreshTokenHash!: string;

  @Column({ name: 'user_agent', type: 'varchar', length: 512, nullable: true })
  @ApiProperty({ description: 'User Agent.', nullable: true })
  userAgent!: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true })
  @ApiProperty({ description: 'Ip Address.', nullable: true })
  ipAddress!: string | null;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Expires At.' })
  expiresAt!: Date;

  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true })
  @ApiProperty({ description: 'Last Used At.', nullable: true })
  lastUsedAt!: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  @ApiProperty({ description: 'Revoked At.', nullable: true })
  revokedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;
}
