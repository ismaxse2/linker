import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class {},
}));

import { PrismaService } from '../../prisma/prisma.service';
import { PrismaUsersRepository } from './prisma-users.repository';

describe('PrismaUsersRepository', () => {
  const createdAt = new Date('2026-07-24T10:00:00.000Z');
  const updatedAt = new Date('2026-07-24T11:00:00.000Z');

  const prismaUser = {
    id: 'user-id',
    email: 'user@example.com',
    passwordHash: 'password-hash',
    twoFactorEnabled: false,
    createdAt,
    updatedAt,
  };

  type PrismaUserRecord = typeof prismaUser;

  type PrismaMock = {
    user: {
      findUnique: jest.Mock<
        (args: unknown) => Promise<PrismaUserRecord | null>
      >;
      create: jest.Mock<(args: unknown) => Promise<PrismaUserRecord>>;
      update: jest.Mock<(args: unknown) => Promise<PrismaUserRecord>>;
    };
  };

  let repository: PrismaUsersRepository;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique:
          jest.fn<(args: unknown) => Promise<PrismaUserRecord | null>>(),
        create: jest.fn<(args: unknown) => Promise<PrismaUserRecord>>(),
        update: jest.fn<(args: unknown) => Promise<PrismaUserRecord>>(),
      },
    };

    repository = new PrismaUsersRepository(prisma as unknown as PrismaService);
  });

  describe('findByEmail', () => {
    it('returns the mapped user when it exists', async () => {
      prisma.user.findUnique.mockResolvedValue(prismaUser);

      const result = await repository.findByEmail('user@example.com');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: {
          email: 'user@example.com',
        },
      });

      expect(result).toEqual(prismaUser);
    });

    it('returns null when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await repository.findByEmail('missing@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('returns the mapped user when it exists', async () => {
      prisma.user.findUnique.mockResolvedValue(prismaUser);

      const result = await repository.findById('user-id');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'user-id',
        },
      });

      expect(result).toEqual(prismaUser);
    });

    it('returns null when the user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await repository.findById('missing-user-id');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('creates and returns a mapped user', async () => {
      prisma.user.create.mockResolvedValue(prismaUser);

      const result = await repository.create({
        email: 'user@example.com',
        passwordHash: 'password-hash',
      });

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'user@example.com',
          passwordHash: 'password-hash',
        },
      });

      expect(result).toEqual(prismaUser);
    });
  });

  describe('updateEmail', () => {
    it('updates the user email', async () => {
      prisma.user.update.mockResolvedValue(prismaUser);

      await repository.updateEmail('user-id', 'new@example.com');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: {
          id: 'user-id',
        },
        data: {
          email: 'new@example.com',
        },
      });
    });
  });

  describe('updatePasswordHash', () => {
    it('updates the password hash', async () => {
      prisma.user.update.mockResolvedValue(prismaUser);

      await repository.updatePasswordHash('user-id', 'new-password-hash');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: {
          id: 'user-id',
        },
        data: {
          passwordHash: 'new-password-hash',
        },
      });
    });
  });

  describe('updateTwoFactorEnabled', () => {
    it.each([true, false])(
      'updates two-factor authentication state to %s',
      async (enabled) => {
        prisma.user.update.mockResolvedValue({
          ...prismaUser,
          twoFactorEnabled: enabled,
        });

        await repository.updateTwoFactorEnabled('user-id', enabled);

        expect(prisma.user.update).toHaveBeenCalledWith({
          where: {
            id: 'user-id',
          },
          data: {
            twoFactorEnabled: enabled,
          },
        });
      },
    );
  });

  it('propagates Prisma errors', async () => {
    const error = new Error('Database error');

    prisma.user.findUnique.mockRejectedValue(error);

    await expect(repository.findById('user-id')).rejects.toBe(error);
  });
});
