import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, email: true, displayName: true, passwordHash: true, isActive: true },
    });
  }

  findById(id: string): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  count(): Promise<number> {
    return this.repository.count();
  }

  async createInitialUser(
    id: string,
    email: string,
    displayName: string,
    passwordHash: string,
  ): Promise<User> {
    const user = this.repository.create({
      id,
      email: email.trim().toLowerCase(),
      displayName: displayName.trim(),
      passwordHash,
      isActive: true,
    });
    return this.repository.save(user);
  }
}
