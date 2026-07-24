import { beforeEach, describe, expect, it } from '@jest/globals';
import { CardBlocksService } from './card-blocks.service';
import { InMemoryCardBlocksRepository } from './repositories/in-memory-card-blocks.repository';
import { InMemoryCardsRepository } from '../cards/repositories/in-memory-cards.repository';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  DividerBlockVariant,
  TextBlockVariant,
} from './entities/card-block-data.types';
import { CardBlockType } from '../generated/prisma/enums';

describe('CardBlocksService', () => {
  let service: CardBlocksService;
  let cardBlocksRepository: InMemoryCardBlocksRepository;
  let cardsRepository: InMemoryCardsRepository;

  beforeEach(() => {
    cardBlocksRepository = new InMemoryCardBlocksRepository();
    cardsRepository = new InMemoryCardsRepository();

    service = new CardBlocksService(cardBlocksRepository, cardsRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates a block at the end of the card', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const block = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Обо мне',
        variant: TextBlockVariant.BODY,
      },
    });

    expect(block.cardId).toBe(card.id);
    expect(block.type).toBe(CardBlockType.TEXT);
    expect(block.position).toBe(0);
    expect(block.data).toEqual({
      text: 'Обо мне',
      variant: TextBlockVariant.BODY,
    });
  });

  it('creates each new block at the next position', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const firstBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Первый блок',
        variant: TextBlockVariant.BODY,
      },
    });

    const secondBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.DIVIDER,
      data: {
        variant: DividerBlockVariant.LINE,
      },
    });

    expect(firstBlock.position).toBe(0);
    expect(secondBlock.position).toBe(1);
  });

  it('throws NotFoundException when card belongs to another user', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Чужая карточка',
      publicId: 'public-id',
    });

    await expect(
      service.create(card.id, 'user-2', {
        type: CardBlockType.TEXT,
        data: {
          text: 'Обо мне',
          variant: TextBlockVariant.BODY,
        },
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when card does not exist', async () => {
    await expect(
      service.create('missing-card-id', 'user-1', {
        type: CardBlockType.TEXT,
        data: {
          text: 'Обо мне',
          variant: TextBlockVariant.BODY,
        },
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('returns all card blocks ordered by position', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Первый',
        variant: TextBlockVariant.BODY,
      },
    });

    await service.create(card.id, 'user-1', {
      type: CardBlockType.DIVIDER,
      data: {
        variant: DividerBlockVariant.LINE,
      },
    });

    const blocks = await service.findAll(card.id, 'user-1');

    expect(blocks).toHaveLength(2);
    expect(blocks[0].position).toBe(0);
    expect(blocks[1].position).toBe(1);
  });

  it('throws NotFoundException when getting blocks of another user card', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Чужая карточка',
      publicId: 'public-id',
    });

    await expect(service.findAll(card.id, 'user-2')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns a block from the card', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const createdBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Обо мне',
        variant: TextBlockVariant.BODY,
      },
    });

    const block = await service.findOne(card.id, createdBlock.id, 'user-1');

    expect(block).toEqual(createdBlock);
  });

  it('throws NotFoundException when block belongs to another card', async () => {
    const firstCard = await cardsRepository.create({
      userId: 'user-1',
      name: 'Первая карточка',
      publicId: 'public-id-1',
    });

    const secondCard = await cardsRepository.create({
      userId: 'user-1',
      name: 'Вторая карточка',
      publicId: 'public-id-2',
    });

    const block = await service.create(firstCard.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Обо мне',
        variant: TextBlockVariant.BODY,
      },
    });

    await expect(
      service.findOne(secondCard.id, block.id, 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates block data', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const block = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Старый текст',
        variant: TextBlockVariant.BODY,
      },
    });

    const updatedBlock = await service.update(card.id, block.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Новый текст',
        variant: TextBlockVariant.HEADING,
      },
    });

    expect(updatedBlock.data).toEqual({
      text: 'Новый текст',
      variant: TextBlockVariant.HEADING,
    });
  });

  it('throws BadRequestException when changing block type', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const block = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Текст',
        variant: TextBlockVariant.BODY,
      },
    });

    await expect(
      service.update(card.id, block.id, 'user-1', {
        type: CardBlockType.DIVIDER,
        data: {
          variant: DividerBlockVariant.LINE,
        },
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('removes a block', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const block = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Удалить меня',
        variant: TextBlockVariant.BODY,
      },
    });

    await service.remove(card.id, block.id, 'user-1');

    const storedBlock = await cardBlocksRepository.findById(block.id);

    expect(storedBlock).toBeNull();
  });

  it('throws NotFoundException when removing a block from another card', async () => {
    const firstCard = await cardsRepository.create({
      userId: 'user-1',
      name: 'Первая карточка',
      publicId: 'public-id-1',
    });

    const secondCard = await cardsRepository.create({
      userId: 'user-1',
      name: 'Вторая карточка',
      publicId: 'public-id-2',
    });

    const block = await service.create(firstCard.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Текст',
        variant: TextBlockVariant.BODY,
      },
    });

    await expect(
      service.remove(secondCard.id, block.id, 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('normalizes positions after removing a block', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const firstBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Первый',
        variant: TextBlockVariant.BODY,
      },
    });

    const secondBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.DIVIDER,
      data: {
        variant: DividerBlockVariant.LINE,
      },
    });

    const thirdBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Третий',
        variant: TextBlockVariant.BODY,
      },
    });

    await service.remove(card.id, secondBlock.id, 'user-1');

    const blocks = await service.findAll(card.id, 'user-1');

    expect(blocks).toHaveLength(2);
    expect(blocks[0].id).toBe(firstBlock.id);
    expect(blocks[0].position).toBe(0);
    expect(blocks[1].id).toBe(thirdBlock.id);
    expect(blocks[1].position).toBe(1);
  });

  it('moves a block to a new position', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    const firstBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Первый',
        variant: TextBlockVariant.BODY,
      },
    });

    const secondBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.DIVIDER,
      data: {
        variant: DividerBlockVariant.LINE,
      },
    });

    const thirdBlock = await service.create(card.id, 'user-1', {
      type: CardBlockType.TEXT,
      data: {
        text: 'Третий',
        variant: TextBlockVariant.BODY,
      },
    });

    await service.updatePosition(card.id, thirdBlock.id, 'user-1', {
      position: 0,
    });

    const blocks = await service.findAll(card.id, 'user-1');

    expect(blocks.map((block) => block.id)).toEqual([
      thirdBlock.id,
      firstBlock.id,
      secondBlock.id,
    ]);

    expect(blocks.map((block) => block.position)).toEqual([0, 1, 2]);
  });

  it('rejects creating more than fifty blocks in one card', async () => {
    const card = await cardsRepository.create({
      userId: 'user-1',
      name: 'Моя карточка',
      publicId: 'public-id',
    });

    for (let index = 0; index < 50; index += 1) {
      await service.create(card.id, 'user-1', {
        type: CardBlockType.TEXT,
        data: {
          text: `Блок ${index + 1}`,
          variant: TextBlockVariant.BODY,
        },
      });
    }

    await expect(
      service.create(card.id, 'user-1', {
        type: CardBlockType.TEXT,
        data: {
          text: 'Лишний блок',
          variant: TextBlockVariant.BODY,
        },
      }),
    ).rejects.toThrow('Card has reached the maximum number of blocks allowed');

    const blocks = await cardBlocksRepository.findByCardId(card.id);

    expect(blocks).toHaveLength(50);
  });
});
