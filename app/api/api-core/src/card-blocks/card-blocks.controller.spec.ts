import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { AuthenticatedUser } from '../auth/jwt/jwt.strategy';
import { CardBlockType } from '../generated/prisma/enums';
import { CardBlocksController } from './card-blocks.controller';
import { CardBlocksService } from './card-blocks.service';
import { TextBlockVariant } from './entities/card-block-data.types';

describe('CardBlocksController', () => {
  let controller: CardBlocksController;
  let service: jest.Mocked<CardBlocksService>;

  const authenticatedUser: AuthenticatedUser = {
    id: 'user-id',
    email: 'user@example.com',
  };

  const authenticatedRequest = {
    user: authenticatedUser,
  };

  beforeEach(() => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      updatePosition: jest.fn(),
      remove: jest.fn(),
    } as unknown as jest.Mocked<CardBlocksService>;

    controller = new CardBlocksController(service);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('creates a block for authenticated user', async () => {
    const dto = {
      type: CardBlockType.TEXT,
      data: {
        text: 'Обо мне',
        variant: TextBlockVariant.BODY,
      },
    };

    const block = {
      id: 'block-1',
      cardId: 'card-1',
      type: CardBlockType.TEXT,
      position: 0,
      data: dto.data,
    };

    service.create.mockResolvedValue(block);

    const result = await controller.create(
      authenticatedRequest as Parameters<CardBlocksController['create']>[0],
      'card-1',
      dto,
    );

    expect(service.create).toHaveBeenCalledWith('card-1', 'user-id', dto);

    expect(result).toEqual(block);
  });

  it('returns all blocks for authenticated user card', async () => {
    service.findAll.mockResolvedValue([]);

    const result = await controller.findAll(
      authenticatedRequest as Parameters<CardBlocksController['findAll']>[0],
      'card-1',
    );

    expect(service.findAll).toHaveBeenCalledWith('card-1', 'user-id');

    expect(result).toEqual([]);
  });

  it('returns one block for authenticated user card', async () => {
    const block = {
      id: 'block-1',
      cardId: 'card-1',
      type: CardBlockType.TEXT,
      position: 0,
      data: {
        text: 'Обо мне',
        variant: TextBlockVariant.BODY,
      },
    };

    service.findOne.mockResolvedValue(block);

    const result = await controller.findOne(
      authenticatedRequest as Parameters<CardBlocksController['findOne']>[0],
      'card-1',
      'block-1',
    );

    expect(service.findOne).toHaveBeenCalledWith(
      'card-1',
      'block-1',
      'user-id',
    );

    expect(result).toEqual(block);
  });

  it('updates a block for authenticated user', async () => {
    const dto = {
      type: CardBlockType.TEXT,
      data: {
        text: 'Новый текст',
        variant: TextBlockVariant.HEADING,
      },
    };

    const block = {
      id: 'block-1',
      cardId: 'card-1',
      type: CardBlockType.TEXT,
      position: 0,
      data: dto.data,
    };

    service.update.mockResolvedValue(block);

    const result = await controller.update(
      authenticatedRequest as Parameters<CardBlocksController['update']>[0],
      'card-1',
      'block-1',
      dto,
    );

    expect(service.update).toHaveBeenCalledWith(
      'card-1',
      'block-1',
      'user-id',
      dto,
    );

    expect(result).toEqual(block);
  });

  it('updates a block position for authenticated user', async () => {
    const dto = {
      position: 2,
    };

    const block = {
      id: 'block-1',
      cardId: 'card-1',
      type: CardBlockType.TEXT,
      position: 2,
      data: {
        text: 'Обо мне',
        variant: TextBlockVariant.BODY,
      },
    };

    service.updatePosition.mockResolvedValue(block);

    const result = await controller.updatePosition(
      authenticatedRequest as Parameters<
        CardBlocksController['updatePosition']
      >[0],
      'card-1',
      'block-1',
      dto,
    );

    expect(service.updatePosition).toHaveBeenCalledWith(
      'card-1',
      'block-1',
      'user-id',
      dto,
    );

    expect(result).toEqual(block);
  });

  it('removes a block for authenticated user', async () => {
    service.remove.mockResolvedValue(undefined);

    const result = await controller.remove(
      authenticatedRequest as Parameters<CardBlocksController['remove']>[0],
      'card-1',
      'block-1',
    );

    expect(service.remove).toHaveBeenCalledWith('card-1', 'block-1', 'user-id');

    expect(result).toBeUndefined();
  });
});
