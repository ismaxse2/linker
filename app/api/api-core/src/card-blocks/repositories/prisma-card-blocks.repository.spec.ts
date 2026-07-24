import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class {},
}));

jest.mock('../../generated/prisma/client', () => {
  class PrismaClientKnownRequestError extends Error {
    code: string;

    constructor(
      message: string,
      options: {
        code: string;
        clientVersion?: string;
      },
    ) {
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
import { CardBlockType } from '../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';
import {
  ButtonType,
  TextBlockVariant,
} from '../entities/card-block-data.types';
import { PrismaCardBlocksRepository } from './prisma-card-blocks.repository';

describe('PrismaCardBlocksRepository', () => {
  type PrismaCardBlockRecord = {
    id: string;
    cardId: string;
    type: CardBlockType;
    position: number;
    data: unknown;
  };

  type TransactionMock = {
    $executeRaw: jest.Mock<(...args: unknown[]) => Promise<number>>;
    cardBlock: {
      count: jest.Mock<(args: unknown) => Promise<number>>;
      aggregate: jest.Mock<
        (args: unknown) => Promise<{
          _max: {
            position: number | null;
          };
        }>
      >;
      create: jest.Mock<(args: unknown) => Promise<PrismaCardBlockRecord>>;
      findFirst: jest.Mock<
        (args: unknown) => Promise<PrismaCardBlockRecord | null>
      >;
      findMany: jest.Mock<(args: unknown) => Promise<PrismaCardBlockRecord[]>>;
      findUnique: jest.Mock<
        (args: unknown) => Promise<PrismaCardBlockRecord | null>
      >;
      update: jest.Mock<(args: unknown) => Promise<PrismaCardBlockRecord>>;
      delete: jest.Mock<(args: unknown) => Promise<PrismaCardBlockRecord>>;
    };
  };

  type PrismaMock = {
    $transaction: jest.Mock<
      (
        callback: (transaction: TransactionMock) => Promise<unknown>,
      ) => Promise<unknown>
    >;
    cardBlock: {
      findMany: jest.Mock<(args: unknown) => Promise<PrismaCardBlockRecord[]>>;
      findUnique: jest.Mock<
        (args: unknown) => Promise<PrismaCardBlockRecord | null>
      >;
      update: jest.Mock<(args: unknown) => Promise<PrismaCardBlockRecord>>;
    };
  };

  const textBlock: PrismaCardBlockRecord = {
    id: 'block-1',
    cardId: 'card-id',
    type: CardBlockType.TEXT,
    position: 0,
    data: {
      text: 'About me',
      variant: TextBlockVariant.BODY,
    },
  };

  const buttonBlock: PrismaCardBlockRecord = {
    id: 'block-2',
    cardId: 'card-id',
    type: CardBlockType.BUTTON,
    position: 1,
    data: {
      buttonType: ButtonType.URL,
      title: 'Portfolio',
      value: 'https://example.com',
    },
  };

  const thirdBlock: PrismaCardBlockRecord = {
    id: 'block-3',
    cardId: 'card-id',
    type: CardBlockType.TEXT,
    position: 2,
    data: {
      text: 'Contacts',
      variant: TextBlockVariant.HEADING,
    },
  };

  let transaction: TransactionMock;
  let prisma: PrismaMock;
  let repository: PrismaCardBlocksRepository;

  function createPrismaError(code: string): Error {
    return new Prisma.PrismaClientKnownRequestError('Prisma error', {
      code,
      clientVersion: 'test',
    });
  }

  beforeEach(() => {
    transaction = {
      $executeRaw: jest.fn<(...args: unknown[]) => Promise<number>>(),
      cardBlock: {
        count: jest.fn<(args: unknown) => Promise<number>>(),
        aggregate: jest.fn<
          (args: unknown) => Promise<{
            _max: {
              position: number | null;
            };
          }>
        >(),
        create: jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord>>(),
        findFirst:
          jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord | null>>(),
        findMany:
          jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord[]>>(),
        findUnique:
          jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord | null>>(),
        update: jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord>>(),
        delete: jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord>>(),
      },
    };

    transaction.$executeRaw.mockResolvedValue(1);

    prisma = {
      $transaction:
        jest.fn<
          (
            callback: (transaction: TransactionMock) => Promise<unknown>,
          ) => Promise<unknown>
        >(),
      cardBlock: {
        findMany:
          jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord[]>>(),
        findUnique:
          jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord | null>>(),
        update: jest.fn<(args: unknown) => Promise<PrismaCardBlockRecord>>(),
      },
    };

    prisma.$transaction.mockImplementation(async (callback) =>
      callback(transaction),
    );

    repository = new PrismaCardBlocksRepository(
      prisma as unknown as PrismaService,
    );
  });

  describe('createAtEnd', () => {
    const createData = {
      cardId: 'card-id',
      type: CardBlockType.TEXT,
      data: {
        text: 'New block',
        variant: TextBlockVariant.BODY,
      },
    };

    it('creates the first block at position zero', async () => {
      const createdBlock: PrismaCardBlockRecord = {
        ...textBlock,
        data: createData.data,
      };

      transaction.cardBlock.count.mockResolvedValue(0);
      transaction.cardBlock.aggregate.mockResolvedValue({
        _max: {
          position: null,
        },
      });
      transaction.cardBlock.create.mockResolvedValue(createdBlock);

      const result = await repository.createAtEnd(createData, 50);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);

      expect(transaction.cardBlock.count).toHaveBeenCalledWith({
        where: {
          cardId: 'card-id',
        },
      });

      expect(transaction.cardBlock.aggregate).toHaveBeenCalledWith({
        where: {
          cardId: 'card-id',
        },
        _max: {
          position: true,
        },
      });

      expect(transaction.cardBlock.create).toHaveBeenCalledWith({
        data: {
          cardId: 'card-id',
          type: CardBlockType.TEXT,
          position: 0,
          data: createData.data,
        },
      });

      expect(result).toEqual(createdBlock);
    });

    it('creates a block after the current last position', async () => {
      const createdBlock: PrismaCardBlockRecord = {
        ...textBlock,
        id: 'new-block',
        position: 4,
        data: createData.data,
      };

      transaction.cardBlock.count.mockResolvedValue(4);
      transaction.cardBlock.aggregate.mockResolvedValue({
        _max: {
          position: 3,
        },
      });
      transaction.cardBlock.create.mockResolvedValue(createdBlock);

      const result = await repository.createAtEnd(createData, 50);

      expect(transaction.cardBlock.create).toHaveBeenCalledWith({
        data: {
          cardId: 'card-id',
          type: CardBlockType.TEXT,
          position: 4,
          data: createData.data,
        },
      });

      expect(result).toEqual(createdBlock);
    });

    it('returns null when the maximum block count is reached', async () => {
      transaction.cardBlock.count.mockResolvedValue(50);

      const result = await repository.createAtEnd(createData, 50);

      expect(result).toBeNull();
      expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);
      expect(transaction.cardBlock.aggregate).not.toHaveBeenCalled();
      expect(transaction.cardBlock.create).not.toHaveBeenCalled();
    });
  });

  describe('findByCardId', () => {
    it('returns mapped blocks ordered by position', async () => {
      prisma.cardBlock.findMany.mockResolvedValue([textBlock, buttonBlock]);

      const result = await repository.findByCardId('card-id');

      expect(prisma.cardBlock.findMany).toHaveBeenCalledWith({
        where: {
          cardId: 'card-id',
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(result).toEqual([textBlock, buttonBlock]);
    });

    it('returns an empty array when the card has no blocks', async () => {
      prisma.cardBlock.findMany.mockResolvedValue([]);

      const result = await repository.findByCardId('card-id');

      expect(result).toEqual([]);
    });
  });

  describe('findById', () => {
    it('returns a mapped block when it exists', async () => {
      prisma.cardBlock.findUnique.mockResolvedValue(textBlock);

      const result = await repository.findById('block-1');

      expect(prisma.cardBlock.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'block-1',
        },
      });

      expect(result).toEqual(textBlock);
    });

    it('returns null when the block does not exist', async () => {
      prisma.cardBlock.findUnique.mockResolvedValue(null);

      const result = await repository.findById('missing-block');

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('updates block data and returns the mapped block', async () => {
      const updatedData = {
        text: 'Updated text',
        variant: TextBlockVariant.HEADING,
      };

      const updatedBlock: PrismaCardBlockRecord = {
        ...textBlock,
        data: updatedData,
      };

      prisma.cardBlock.update.mockResolvedValue(updatedBlock);

      const result = await repository.update('block-1', updatedData);

      expect(prisma.cardBlock.update).toHaveBeenCalledWith({
        where: {
          id: 'block-1',
        },
        data: {
          data: updatedData,
        },
      });

      expect(result).toEqual(updatedBlock);
    });

    it('returns null when Prisma throws P2025', async () => {
      prisma.cardBlock.update.mockRejectedValue(createPrismaError('P2025'));

      const result = await repository.update('missing-block', {
        text: 'Updated text',
        variant: TextBlockVariant.BODY,
      });

      expect(result).toBeNull();
    });

    it('propagates unexpected Prisma errors', async () => {
      const error = createPrismaError('P2002');

      prisma.cardBlock.update.mockRejectedValue(error);

      await expect(
        repository.update('block-1', {
          text: 'Updated text',
          variant: TextBlockVariant.BODY,
        }),
      ).rejects.toBe(error);
    });

    it('propagates non-Prisma errors', async () => {
      const error = new Error('Database error');

      prisma.cardBlock.update.mockRejectedValue(error);

      await expect(
        repository.update('block-1', {
          text: 'Updated text',
          variant: TextBlockVariant.BODY,
        }),
      ).rejects.toBe(error);
    });
  });

  describe('removeAndNormalize', () => {
    it('returns false when the block does not exist', async () => {
      transaction.cardBlock.findFirst.mockResolvedValue(null);

      const result = await repository.removeAndNormalize(
        'card-id',
        'missing-block',
      );

      expect(result).toBe(false);

      expect(transaction.cardBlock.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'missing-block',
          cardId: 'card-id',
        },
      });

      expect(transaction.cardBlock.delete).not.toHaveBeenCalled();
      expect(transaction.cardBlock.findMany).not.toHaveBeenCalled();
      expect(transaction.cardBlock.update).not.toHaveBeenCalled();
    });

    it('deletes a block and rewrites remaining positions', async () => {
      transaction.cardBlock.findFirst.mockResolvedValue(buttonBlock);
      transaction.cardBlock.delete.mockResolvedValue(buttonBlock);
      transaction.cardBlock.findMany.mockResolvedValue([textBlock, thirdBlock]);
      transaction.cardBlock.update.mockImplementation((arguments_) => {
        const argumentsObject = arguments_ as {
          where: {
            id: string;
          };
          data: {
            position: number;
          };
        };

        const original =
          argumentsObject.where.id === textBlock.id ? textBlock : thirdBlock;

        return Promise.resolve({
          ...original,
          position: argumentsObject.data.position,
        });
      });

      const result = await repository.removeAndNormalize('card-id', 'block-2');

      expect(result).toBe(true);
      expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);

      expect(transaction.cardBlock.delete).toHaveBeenCalledWith({
        where: {
          id: 'block-2',
        },
      });

      expect(transaction.cardBlock.findMany).toHaveBeenCalledWith({
        where: {
          cardId: 'card-id',
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(1, {
        where: {
          id: 'block-1',
        },
        data: {
          position: -1,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(2, {
        where: {
          id: 'block-3',
        },
        data: {
          position: -2,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(3, {
        where: {
          id: 'block-1',
        },
        data: {
          position: 0,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(4, {
        where: {
          id: 'block-3',
        },
        data: {
          position: 1,
        },
      });
    });

    it('handles deleting the only block in a card', async () => {
      transaction.cardBlock.findFirst.mockResolvedValue(textBlock);
      transaction.cardBlock.delete.mockResolvedValue(textBlock);
      transaction.cardBlock.findMany.mockResolvedValue([]);

      const result = await repository.removeAndNormalize('card-id', 'block-1');

      expect(result).toBe(true);
      expect(transaction.cardBlock.update).not.toHaveBeenCalled();
    });
  });

  describe('move', () => {
    it('returns null when the block does not exist in the card', async () => {
      transaction.cardBlock.findMany.mockResolvedValue([
        textBlock,
        buttonBlock,
      ]);

      const result = await repository.move('card-id', 'missing-block', 1);

      expect(result).toBeNull();
      expect(transaction.cardBlock.update).not.toHaveBeenCalled();
      expect(transaction.cardBlock.findUnique).not.toHaveBeenCalled();
    });

    it('moves a block to the requested position', async () => {
      transaction.cardBlock.findMany.mockResolvedValue([
        textBlock,
        buttonBlock,
        thirdBlock,
      ]);
      transaction.cardBlock.update.mockImplementation((arguments_) => {
        const argumentsObject = arguments_ as {
          where: {
            id: string;
          };
          data: {
            position: number;
          };
        };

        const blocks = [textBlock, buttonBlock, thirdBlock];

        const original = blocks.find(
          (block) => block.id === argumentsObject.where.id,
        );

        if (!original) {
          return Promise.reject(new Error('Unexpected block'));
        }

        return Promise.resolve({
          ...original,
          position: argumentsObject.data.position,
        });
      });
      transaction.cardBlock.findUnique.mockResolvedValue({
        ...textBlock,
        position: 2,
      });

      const result = await repository.move('card-id', 'block-1', 2);

      expect(transaction.cardBlock.findMany).toHaveBeenCalledWith({
        where: {
          cardId: 'card-id',
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(1, {
        where: {
          id: 'block-2',
        },
        data: {
          position: -1,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(2, {
        where: {
          id: 'block-3',
        },
        data: {
          position: -2,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(3, {
        where: {
          id: 'block-1',
        },
        data: {
          position: -3,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(4, {
        where: {
          id: 'block-2',
        },
        data: {
          position: 0,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(5, {
        where: {
          id: 'block-3',
        },
        data: {
          position: 1,
        },
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(6, {
        where: {
          id: 'block-1',
        },
        data: {
          position: 2,
        },
      });

      expect(transaction.cardBlock.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'block-1',
        },
      });

      expect(result).toEqual({
        ...textBlock,
        position: 2,
      });
    });

    it('moves a block to the end when the position is too large', async () => {
      transaction.cardBlock.findMany.mockResolvedValue([
        textBlock,
        buttonBlock,
        thirdBlock,
      ]);
      transaction.cardBlock.update.mockResolvedValue(textBlock);
      transaction.cardBlock.findUnique.mockResolvedValue({
        ...textBlock,
        position: 2,
      });

      const result = await repository.move('card-id', 'block-1', 100);

      expect(result).toEqual({
        ...textBlock,
        position: 2,
      });

      expect(transaction.cardBlock.update).toHaveBeenNthCalledWith(6, {
        where: {
          id: 'block-1',
        },
        data: {
          position: 2,
        },
      });
    });

    it('returns null when the updated block cannot be found', async () => {
      transaction.cardBlock.findMany.mockResolvedValue([
        textBlock,
        buttonBlock,
      ]);
      transaction.cardBlock.update.mockResolvedValue(textBlock);
      transaction.cardBlock.findUnique.mockResolvedValue(null);

      const result = await repository.move('card-id', 'block-1', 1);

      expect(result).toBeNull();
    });
  });
});
