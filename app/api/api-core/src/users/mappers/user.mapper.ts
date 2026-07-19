import { User as PrismaUser } from '../../generated/prisma/client';

import { User } from '../entities/user.entity';

export class UserMapper {
  static toDomain(user: PrismaUser): User {
    return {
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
