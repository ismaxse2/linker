import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { CardsService } from './cards.service';
import { CardsRepository } from './repositories/cards.repository';
import { InMemoryCardsRepository } from './repositories/in-memory-cards.repository';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InMemoryCardBlocksRepository } from '../card-blocks/repositories/in-memory-card-blocks.repository';
import { CardBlocksRepository } from '../card-blocks/repositories/card-blocks.repository';
import { CardBlockType } from '../generated/prisma/enums';
import { TextBlockVariant } from '../card-blocks/entities/card-block-data.types';
import { StorageService } from '../storage/storage.service';
import { ImageProcessorService } from '../images/image-processor.service';

describe('CardsService', () => {
  let service: CardsService;
  let cardBlocksRepository: InMemoryCardBlocksRepository;
  let imageProcessor: jest.Mocked<ImageProcessorService>;
  let storageService: jest.Mocked<StorageService>;
  let repository: InMemoryCardsRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CardsService,
        {
          provide: CardsRepository,
          useClass: InMemoryCardsRepository,
        },
        {
          provide: CardBlocksRepository,
          useClass: InMemoryCardBlocksRepository,
        },
        {
          provide: ImageProcessorService,
          useValue: {
            processAvatar: jest.fn(),
          },
        },
        {
          provide: StorageService,
          useValue: {
            upload: jest.fn(),
            remove: jest.fn(),
            getPublicUrl: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CardsService>(CardsService);

    repository = module.get<InMemoryCardsRepository>(CardsRepository);

    cardBlocksRepository =
      module.get<InMemoryCardBlocksRepository>(CardBlocksRepository);

    imageProcessor = module.get(ImageProcessorService);
    storageService = module.get(StorageService);

    imageProcessor.processAvatar.mockReset();
    storageService.upload.mockReset();
    storageService.remove.mockReset();
    storageService.getPublicUrl.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a card', async () => {
    const card = await service.create('user-id', {
      name: 'Первая',
    });

    expect(card.name).toBe('Первая');
    expect(card.userId).toBe('user-id');
    expect(card.id).toBeDefined();
    expect(card.publicId).toBeDefined();
    expect(card.createdAt).toBeInstanceOf(Date);
  });

  it('should reject creating more than three cards', async () => {
    await service.create('user-id', { name: 'Первая' });
    await service.create('user-id', { name: 'Вторая' });
    await service.create('user-id', { name: 'Третья' });

    await expect(
      service.create('user-id', { name: 'Четвёртая' }),
    ).rejects.toThrow(ConflictException);
  });

  it('should find all cards for a user', async () => {
    await service.create('user-id', { name: 'Первая' });
    await service.create('user-id', { name: 'Вторая' });

    const cards = await service.findAll('user-id');

    expect(cards).toHaveLength(2);
    expect(cards.map((card) => card.name)).toEqual(
      expect.arrayContaining(['Первая', 'Вторая']),
    );
  });

  it('should return only cards belonging to the user', async () => {
    await service.create('user-1', { name: 'Первая' });
    await service.create('user-2', { name: 'Чужая' });

    const cards = await service.findAll('user-1');

    expect(cards).toHaveLength(1);
    expect(cards[0].name).toBe('Первая');
  });

  it('should return an empty array when user has no cards', async () => {
    const cards = await service.findAll('user-id');

    expect(cards).toEqual([]);
  });

  it('should find a card by publicId with blocks', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Первая',
    });

    const createdBlock = await cardBlocksRepository.createAtEnd(
      {
        cardId: createdCard.id,
        type: CardBlockType.TEXT,
        data: {
          text: 'Обо мне',
          variant: TextBlockVariant.BODY,
        },
      },
      50,
    );

    expect(createdBlock).not.toBeNull();

    const foundCard = await service.findByPublicId(createdCard.publicId);

    expect(foundCard.id).toBe(createdCard.id);
    expect(foundCard.name).toBe(createdCard.name);

    expect(foundCard.blocks).toHaveLength(1);
    expect(foundCard.blocks[0].type).toBe(CardBlockType.TEXT);
    expect(foundCard.blocks[0].data).toEqual({
      text: 'Обо мне',
      variant: TextBlockVariant.BODY,
    });
  });

  it('should return an empty blocks array when public card has no blocks', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Первая',
    });

    const foundCard = await service.findByPublicId(createdCard.publicId);

    expect(foundCard.blocks).toEqual([]);
  });

  it('should throw NotFoundException when card is not found by publicId', async () => {
    await expect(
      service.findByPublicId('non-existent-public-id'),
    ).rejects.toThrow(NotFoundException);
  });

  it('should find a card by id', async () => {
    const createdCard = await service.create('user-id', { name: 'Первая' });

    const foundCard = await service.findById(createdCard.id);

    expect(foundCard.id).toBe(createdCard.id);
    expect(foundCard.name).toBe(createdCard.name);
  });

  it('should throw NotFoundException when card is not found by id', async () => {
    await expect(service.findById('non-existent-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should update a card', async () => {
    const createdCard = await service.create('user-id', { name: 'Первая' });

    const updatedCard = await service.update('user-id', createdCard.id, {
      name: 'Обновлённая',
    });

    expect(updatedCard.id).toBe(createdCard.id);
    expect(updatedCard.name).toBe('Обновлённая');
    expect(updatedCard.userId).toBe('user-id');
    expect(updatedCard.publicId).toBe(createdCard.publicId);
  });

  it('should throw NotFoundException when updating a non-existent card', async () => {
    await expect(
      service.update('user-id', 'non-existent-id', { name: 'Обновлённая' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should throw ForbiddenException when updating a card that does not belong to the user', async () => {
    const createdCard = await service.create('user-1', { name: 'Первая' });

    await expect(
      service.update('user-2', createdCard.id, { name: 'Обновлённая' }),
    ).rejects.toThrow(ForbiddenException);

    const unchangedCard = await service.findById(createdCard.id);

    expect(unchangedCard.name).toBe('Первая');
  });

  it('should remove a card', async () => {
    const createdCard = await service.create('user-id', { name: 'Первая' });

    await service.remove('user-id', createdCard.id);

    await expect(service.findById(createdCard.id)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should throw NotFoundException when removing a non-existent card', async () => {
    await expect(service.remove('user-id', 'non-existent-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should throw ForbiddenException when removing a card that does not belong to the user', async () => {
    const createdCard = await service.create('user-1', { name: 'Первая' });

    await expect(service.remove('user-2', createdCard.id)).rejects.toThrow(
      ForbiddenException,
    );

    const existingCard = await service.findById(createdCard.id);
    expect(existingCard).toBeDefined();
  });

  it('should find a card that belongs to the user', async () => {
    const createdCard = await service.create('user-1', { name: 'Первая' });

    const foundCard = await service.findOne('user-1', createdCard.id);

    expect(foundCard.id).toBe(createdCard.id);
  });

  it('should throw NotFoundException when card does not exist', async () => {
    await expect(service.findOne('user-1', 'non-existent-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should throw ForbiddenException when card belongs to another user', async () => {
    const createdCard = await service.create('user-1', { name: 'Первая' });

    await expect(service.findOne('user-2', createdCard.id)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should update card profile', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Основная карточка',
    });

    const updatedCard = await service.updateProfile(createdCard.id, 'user-id', {
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
    });

    expect(updatedCard.id).toBe(createdCard.id);
    expect(updatedCard.title).toBe('Максим Иванов');
    expect(updatedCard.subtitle).toBe('Руководитель агентства');
    expect(updatedCard.name).toBe('Основная карточка');
  });

  it('should clear one card profile field', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Основная карточка',
    });

    await service.updateProfile(createdCard.id, 'user-id', {
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
    });

    const updatedCard = await service.updateProfile(createdCard.id, 'user-id', {
      title: '',
    });

    expect(updatedCard.title).toBeNull();
    expect(updatedCard.subtitle).toBe('Руководитель агентства');
  });

  it('should throw ForbiddenException when updating another user card profile', async () => {
    const createdCard = await service.create('user-1', {
      name: 'Основная карточка',
    });

    await expect(
      service.updateProfile(createdCard.id, 'user-2', {
        title: 'Новый заголовок',
      }),
    ).rejects.toThrow(ForbiddenException);

    const unchangedCard = await service.findById(createdCard.id);

    expect(unchangedCard.title).toBeNull();
  });

  it('should update card avatar', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Основная карточка',
    });

    imageProcessor.processAvatar.mockResolvedValue({
      buffer: Buffer.from('processed-image'),
      mimeType: 'image/webp',
      extension: 'webp',
      width: 512,
      height: 512,
      size: 15,
    });

    storageService.upload.mockResolvedValue({
      key: 'avatars/generated.webp',
    });

    const updatedCard = await service.updateAvatar(
      createdCard.id,
      'user-id',
      Buffer.from('original-image'),
    );

    expect(imageProcessor.processAvatar).toHaveBeenCalledWith(
      Buffer.from('original-image'),
    );

    expect(storageService.upload).toHaveBeenCalledWith(
      expect.objectContaining({
        buffer: Buffer.from('processed-image'),
        contentType: 'image/webp',
      }),
    );

    expect(updatedCard.avatarKey).toMatch(
      new RegExp(`^avatars/${createdCard.id}/.+\\.webp$`),
    );
  });

  it('should remove old avatar after uploading a new one', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Основная карточка',
    });

    await repository.updateAvatar(createdCard.id, {
      avatarKey: 'avatars/old-avatar.webp',
    });

    imageProcessor.processAvatar.mockResolvedValue({
      buffer: Buffer.from('processed-image'),
      mimeType: 'image/webp',
      extension: 'webp',
      width: 512,
      height: 512,
      size: 15,
    });

    storageService.upload.mockResolvedValue({
      key: 'avatars/generated.webp',
    });

    await service.updateAvatar(
      createdCard.id,
      'user-id',
      Buffer.from('original-image'),
    );

    expect(storageService.remove).toHaveBeenCalledWith(
      'avatars/old-avatar.webp',
    );
  });

  it('should remove card avatar', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Основная карточка',
    });

    await repository.updateAvatar(createdCard.id, {
      avatarKey: 'avatars/card-id/avatar.webp',
    });

    storageService.remove.mockResolvedValue(undefined);

    const updatedCard = await service.removeAvatar(createdCard.id, 'user-id');

    expect(storageService.remove).toHaveBeenCalledWith(
      'avatars/card-id/avatar.webp',
    );

    expect(updatedCard.avatarKey).toBeNull();
  });

  it('should not call storage when card has no avatar', async () => {
    const createdCard = await service.create('user-id', {
      name: 'Основная карточка',
    });

    const result = await service.removeAvatar(createdCard.id, 'user-id');

    expect(storageService.remove).not.toHaveBeenCalled();
    expect(result.avatarKey).toBeNull();
  });
});
