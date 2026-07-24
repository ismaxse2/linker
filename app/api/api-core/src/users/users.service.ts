import { Injectable } from '@nestjs/common';

import { User } from './entities/user.entity';
import {
  CreateUserData,
  UsersRepository,
} from './repositories/users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findByEmail(email: string): Promise<User | null> {
    const normalizedEmail = this.normalizeEmail(email);

    return this.usersRepository.findByEmail(normalizedEmail);
  }

  async findById(userId: string): Promise<User | null> {
    return this.usersRepository.findById(userId);
  }

  async create(data: CreateUserData): Promise<User> {
    const normalizedEmail = this.normalizeEmail(data.email);

    return this.usersRepository.create({
      email: normalizedEmail,
      passwordHash: data.passwordHash,
    });
  }

  async updateEmail(userId: string, email: string): Promise<void> {
    const normalizedEmail = this.normalizeEmail(email);

    await this.usersRepository.updateEmail(userId, normalizedEmail);
  }

  async updatePasswordHash(
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    await this.usersRepository.updatePasswordHash(userId, passwordHash);
  }

  async updateTwoFactorEnabled(
    userId: string,
    enabled: boolean,
  ): Promise<void> {
    await this.usersRepository.updateTwoFactorEnabled(userId, enabled);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
