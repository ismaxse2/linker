import { describe, expect, it } from '@jest/globals';
import { User as PrismaUser } from '../../generated/prisma/client';
import { UserMapper } from './user.mapper';

describe('UserMapper', () => {
  describe('toDomain', () => {
    it('maps a Prisma user to a domain entity', () => {
      const createdAt = new Date('2026-07-24T10:00:00.000Z');
      const updatedAt = new Date('2026-07-24T11:00:00.000Z');

      const prismaUser: PrismaUser = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'password-hash',
        twoFactorEnabled: true,
        createdAt,
        updatedAt,
      };

      const result = UserMapper.toDomain(prismaUser);

      expect(result).toEqual({
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'password-hash',
        twoFactorEnabled: true,
        createdAt,
        updatedAt,
      });
    });
  });
});
