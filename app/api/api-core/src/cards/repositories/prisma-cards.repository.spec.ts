import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class {},
}));

jest.mock('../../generated/prisma/client', () => {
  class PrismaClientKnownRequestError extends Error {
    code: string;

    constructor(message: string, options: { code: string }) {
      super(message);
      this.code = options.code;
    }
  }

  return {
    Prisma: {
      PrismaClientKnownRequestError,
    },
  };
});

import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Card } from '../entities/card.entity';
import { PrismaCardsRepository } from './prisma-cards.repository';

describe('PrismaCardsRepository', () => {
  const createdAt = new Date('2026-07-24T10:00:00.000Z');

  const prismaCard: Card = {
    id: 'card-id',
    publicId: 'public-id',
    userId: 'user-id',
    name: 'My card',
    title: 'John Doe',
    subtitle: 'Backend developer',
    avatarKey: 'avatars/card-id.webp',
    createdAt,
  };

  type PrismaMock = {
    card: {
      count: jest.Mock<(args: unknown) => Promise<number>>;
      findMany: jest.Mock<(args: unknown) => Promise<Card[]>>;
      findUnique: jest.Mock<(args: unknown) => Promise<Card | null>>;
      create: jest.Mock<(args: unknown) => Promise<Card>>;
      update: jest.Mock<(args: unknown) => Promise<Card>>;
      delete: jest.Mock<(args: unknown) => Promise<Card>>;
    };
  };

  let prisma: PrismaMock;
  let repository: PrismaCardsRepository;

  function createPrismaError(code: string): Error {
    return new Prisma.PrismaClientKnownRequestError('Prisma error', {
      code,
      clientVersion: 'test',
    });
  }

  beforeEach(() => {
    prisma = {
      card: {
        count: jest.fn<(args: unknown) => Promise<number>>(),
        findMany: jest.fn<(args: unknown) => Promise<Card[]>>(),
        findUnique: jest.fn<(args: unknown) => Promise<Card | null>>(),
        create: jest.fn<(args: unknown) => Promise<Card>>(),
        update: jest.fn<(args: unknown) => Promise<Card>>(),
        delete: jest.fn<(args: unknown) => Promise<Card>>(),
      },
    };

    repository = new PrismaCardsRepository(prisma as unknown as PrismaService);
  });

  describe('countByUserId', () => {
    it('returns the number of cards owned by a user', async () => {
      prisma.card.count.mockResolvedValue(2);

      const result = await repository.countByUserId('user-id');

      expect(prisma.card.count).toHaveBeenCalledWith({
        where: {
          userId: 'user-id',
        },
      });
      expect(result).toBe(2);
    });
  });

  describe('findAllByUserId', () => {
    it('returns cards ordered by creation date descending', async () => {
      prisma.card.findMany.mockResolvedValue([prismaCard]);

      const result = await repository.findAllByUserId('user-id');

      expect(prisma.card.findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-id',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
      expect(result).toEqual([prismaCard]);
    });

    it('returns an empty array when the user has no cards', async () => {
      prisma.card.findMany.mockResolvedValue([]);

      const result = await repository.findAllByUserId('user-id');

      expect(result).toEqual([]);
    });
  });

  describe('findByPublicId', () => {
    it('returns a card when it exists', async () => {
      prisma.card.findUnique.mockResolvedValue(prismaCard);

      const result = await repository.findByPublicId('public-id');

      expect(prisma.card.findUnique).toHaveBeenCalledWith({
        where: {
          publicId: 'public-id',
        },
      });
      expect(result).toEqual(prismaCard);
    });

    it('returns null when the card does not exist', async () => {
      prisma.card.findUnique.mockResolvedValue(null);

      const result = await repository.findByPublicId('missing-id');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('returns a card when it exists', async () => {
      prisma.card.findUnique.mockResolvedValue(prismaCard);

      const result = await repository.findById('card-id');

      expect(prisma.card.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
      });
      expect(result).toEqual(prismaCard);
    });

    it('returns null when the card does not exist', async () => {
      prisma.card.findUnique.mockResolvedValue(null);

      const result = await repository.findById('missing-id');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('creates and returns a card', async () => {
      prisma.card.create.mockResolvedValue(prismaCard);

      const result = await repository.create({
        publicId: 'public-id',
        userId: 'user-id',
        name: 'My card',
      });

      expect(prisma.card.create).toHaveBeenCalledWith({
        data: {
          publicId: 'public-id',
          userId: 'user-id',
          name: 'My card',
        },
      });
      expect(result).toEqual(prismaCard);
    });
  });

  describe('update', () => {
    it('updates and returns a card', async () => {
      const updatedCard: Card = {
        ...prismaCard,
        name: 'Updated card',
      };

      prisma.card.update.mockResolvedValue(updatedCard);

      const result = await repository.update('card-id', {
        name: 'Updated card',
      });

      expect(prisma.card.update).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
        data: {
          name: 'Updated card',
        },
      });
      expect(result).toEqual(updatedCard);
    });

    it('returns null when Prisma throws P2025', async () => {
      prisma.card.update.mockRejectedValue(createPrismaError('P2025'));

      const result = await repository.update('missing-id', {
        name: 'Updated card',
      });

      expect(result).toBeNull();
    });

    it('propagates unexpected Prisma errors', async () => {
      const error = createPrismaError('P2002');

      prisma.card.update.mockRejectedValue(error);

      await expect(
        repository.update('card-id', {
          name: 'Updated card',
        }),
      ).rejects.toBe(error);
    });

    it('propagates non-Prisma errors', async () => {
      const error = new Error('Database connection failed');

      prisma.card.update.mockRejectedValue(error);

      await expect(
        repository.update('card-id', {
          name: 'Updated card',
        }),
      ).rejects.toBe(error);
    });
  });

  describe('updateProfile', () => {
    it('updates and returns the card profile', async () => {
      const updatedCard: Card = {
        ...prismaCard,
        title: 'New title',
        subtitle: 'New subtitle',
      };

      prisma.card.update.mockResolvedValue(updatedCard);

      const result = await repository.updateProfile('card-id', {
        title: 'New title',
        subtitle: 'New subtitle',
      });

      expect(prisma.card.update).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
        data: {
          title: 'New title',
          subtitle: 'New subtitle',
        },
      });
      expect(result).toEqual(updatedCard);
    });

    it('supports clearing the title and subtitle', async () => {
      const updatedCard: Card = {
        ...prismaCard,
        title: null,
        subtitle: null,
      };

      prisma.card.update.mockResolvedValue(updatedCard);

      const result = await repository.updateProfile('card-id', {
        title: null,
        subtitle: null,
      });

      expect(prisma.card.update).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
        data: {
          title: null,
          subtitle: null,
        },
      });
      expect(result).toEqual(updatedCard);
    });

    it('returns null when Prisma throws P2025', async () => {
      prisma.card.update.mockRejectedValue(createPrismaError('P2025'));

      const result = await repository.updateProfile('missing-id', {
        title: 'Title',
      });

      expect(result).toBeNull();
    });

    it('propagates unexpected errors', async () => {
      const error = createPrismaError('P2002');

      prisma.card.update.mockRejectedValue(error);

      await expect(
        repository.updateProfile('card-id', {
          title: 'Title',
        }),
      ).rejects.toBe(error);
    });
  });

  describe('updateAvatar', () => {
    it('updates and returns the avatar key', async () => {
      const updatedCard: Card = {
        ...prismaCard,
        avatarKey: 'avatars/new-avatar.webp',
      };

      prisma.card.update.mockResolvedValue(updatedCard);

      const result = await repository.updateAvatar('card-id', {
        avatarKey: 'avatars/new-avatar.webp',
      });

      expect(prisma.card.update).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
        data: {
          avatarKey: 'avatars/new-avatar.webp',
        },
      });
      expect(result).toEqual(updatedCard);
    });

    it('supports removing the avatar', async () => {
      const updatedCard: Card = {
        ...prismaCard,
        avatarKey: null,
      };

      prisma.card.update.mockResolvedValue(updatedCard);

      const result = await repository.updateAvatar('card-id', {
        avatarKey: null,
      });

      expect(prisma.card.update).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
        data: {
          avatarKey: null,
        },
      });
      expect(result).toEqual(updatedCard);
    });

    it('returns null when Prisma throws P2025', async () => {
      prisma.card.update.mockRejectedValue(createPrismaError('P2025'));

      const result = await repository.updateAvatar('missing-id', {
        avatarKey: null,
      });

      expect(result).toBeNull();
    });

    it('propagates unexpected errors', async () => {
      const error = new Error('Database error');

      prisma.card.update.mockRejectedValue(error);

      await expect(
        repository.updateAvatar('card-id', {
          avatarKey: null,
        }),
      ).rejects.toBe(error);
    });
  });

  describe('delete', () => {
    it('deletes a card and returns true', async () => {
      prisma.card.delete.mockResolvedValue(prismaCard);

      const result = await repository.delete('card-id');

      expect(prisma.card.delete).toHaveBeenCalledWith({
        where: {
          id: 'card-id',
        },
      });
      expect(result).toBe(true);
    });

    it('returns false when Prisma throws P2025', async () => {
      prisma.card.delete.mockRejectedValue(createPrismaError('P2025'));

      const result = await repository.delete('missing-id');

      expect(result).toBe(false);
    });

    it('propagates unexpected errors', async () => {
      const error = createPrismaError('P2003');

      prisma.card.delete.mockRejectedValue(error);

      await expect(repository.delete('card-id')).rejects.toBe(error);
    });
  });
});
