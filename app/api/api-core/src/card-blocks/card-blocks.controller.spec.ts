import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { CardBlockType } from '../generated/prisma/enums';
import { TextBlockVariant } from './entities/card-block-data.types';
import { CardBlocksController } from './card-blocks.controller';
import { CardBlocksService } from './card-blocks.service';

describe('CardBlocksController', () => {
  let controller: CardBlocksController;
  let service: jest.Mocked<CardBlocksService>;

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

  it('creates a block', async () => {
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

    const result = await controller.create('card-1', dto);

    expect(service.create).toHaveBeenCalledWith('card-1', 'user-id', dto);

    expect(result).toEqual(block);
  });

  it('returns all blocks', async () => {
    service.findAll.mockResolvedValue([]);

    const result = await controller.findAll('card-1');

    expect(service.findAll).toHaveBeenCalledWith('card-1', 'user-id');

    expect(result).toEqual([]);
  });

  it('returns one block', async () => {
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

    const result = await controller.findOne('card-1', 'block-1');

    expect(service.findOne).toHaveBeenCalledWith(
      'card-1',
      'block-1',
      'user-id',
    );

    expect(result).toEqual(block);
  });

  it('updates a block', async () => {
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

    const result = await controller.update('card-1', 'block-1', dto);

    expect(service.update).toHaveBeenCalledWith(
      'card-1',
      'block-1',
      'user-id',
      dto,
    );

    expect(result).toEqual(block);
  });

  it('updates a block position', async () => {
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

    const result = await controller.updatePosition('card-1', 'block-1', dto);

    expect(service.updatePosition).toHaveBeenCalledWith(
      'card-1',
      'block-1',
      'user-id',
      dto,
    );

    expect(result).toEqual(block);
  });

  it('removes a block', async () => {
    service.remove.mockResolvedValue(undefined);

    await controller.remove('card-1', 'block-1');

    expect(service.remove).toHaveBeenCalledWith('card-1', 'block-1', 'user-id');
  });
});
