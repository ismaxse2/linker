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

  async create(data: CreateUserData): Promise<User> {
    const normalizedEmail = this.normalizeEmail(data.email);

    return this.usersRepository.create({
      email: normalizedEmail,
      passwordHash: data.passwordHash,
    });
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
