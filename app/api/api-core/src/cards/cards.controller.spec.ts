import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';

import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';
import { StorageService } from '../storage/storage.service';

describe('CardsController', () => {
  let controller: CardsController;

  const cardsServiceMock: Pick<
    jest.Mocked<CardsService>,
    | 'create'
    | 'findAll'
    | 'findOne'
    | 'findByPublicId'
    | 'update'
    | 'updateProfile'
    | 'remove'
    | 'updateAvatar'
    | 'removeAvatar'
  > = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByPublicId: jest.fn(),
    update: jest.fn(),
    updateProfile: jest.fn(),
    remove: jest.fn(),
    updateAvatar: jest.fn(),
    removeAvatar: jest.fn(),
  };

  const storageServiceMock: Pick<
    jest.Mocked<StorageService>,
    'getPublicUrl'
  > = {
    getPublicUrl: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CardsController],
      providers: [
        {
          provide: CardsService,
          useValue: cardsServiceMock,
        },
        {
          provide: StorageService,
          useValue: storageServiceMock,
        },
      ],
    }).compile();

    controller = module.get<CardsController>(CardsController);

    cardsServiceMock.create.mockReset();
    cardsServiceMock.findAll.mockReset();
    cardsServiceMock.findOne.mockReset();
    cardsServiceMock.findByPublicId.mockReset();
    cardsServiceMock.update.mockReset();
    cardsServiceMock.updateProfile.mockReset();
    cardsServiceMock.remove.mockReset();
    cardsServiceMock.updateAvatar.mockReset();
    storageServiceMock.getPublicUrl.mockReset();
    cardsServiceMock.removeAvatar.mockReset();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create a card', async () => {
    const createdAt = new Date();

    cardsServiceMock.create.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Первая',
      title: null,
      subtitle: null,
      avatarKey: null,
      createdAt,
    });

    const result = await controller.create({
      name: 'Первая',
    });

    expect(cardsServiceMock.create).toHaveBeenCalledWith('user-id', {
      name: 'Первая',
    });

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Первая',
      title: null,
      subtitle: null,
      avatarUrl: null,
      createdAt,
    });
  });

  it('should return all user cards', async () => {
    const createdAt = new Date();

    cardsServiceMock.findAll.mockResolvedValue([
      {
        id: 'card-1',
        publicId: 'public-1',
        userId: 'user-id',
        name: 'Первая',
        title: 'Максим Иванов',
        subtitle: 'Руководитель агентства',
        avatarKey: null,
        createdAt,
      },
      {
        id: 'card-2',
        publicId: 'public-2',
        userId: 'user-id',
        name: 'Вторая',
        title: null,
        subtitle: null,
        avatarKey: null,
        createdAt,
      },
    ]);

    const result = await controller.findAll();

    expect(cardsServiceMock.findAll).toHaveBeenCalledWith('user-id');

    expect(result).toEqual([
      {
        id: 'card-1',
        publicId: 'public-1',
        name: 'Первая',
        title: 'Максим Иванов',
        subtitle: 'Руководитель агентства',
        avatarUrl: null,
        createdAt,
      },
      {
        id: 'card-2',
        publicId: 'public-2',
        name: 'Вторая',
        title: null,
        subtitle: null,
        avatarUrl: null,
        createdAt,
      },
    ]);
  });

  it('should return one user card', async () => {
    const createdAt = new Date();

    cardsServiceMock.findOne.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Первая',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarKey: null,
      createdAt,
    });

    const result = await controller.findOne('card-id');

    expect(cardsServiceMock.findOne).toHaveBeenCalledWith('user-id', 'card-id');

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Первая',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarUrl: null,
      createdAt,
    });
  });

  it('should return a public card with blocks', async () => {
    const createdAt = new Date();

    cardsServiceMock.findByPublicId.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Первая',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarKey: 'avatars/card-id/avatar.webp',
      createdAt,
      blocks: [],
    });

    storageServiceMock.getPublicUrl.mockReturnValue(
      'http://localhost:9000/linker/avatars/card-id/avatar.webp',
    );

    const result = await controller.findByPublicId('public-id');

    expect(cardsServiceMock.findByPublicId).toHaveBeenCalledWith('public-id');

    expect(storageServiceMock.getPublicUrl).toHaveBeenCalledWith(
      'avatars/card-id/avatar.webp',
    );

    expect(result).toEqual({
      publicId: 'public-id',
      name: 'Первая',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarUrl: 'http://localhost:9000/linker/avatars/card-id/avatar.webp',
      createdAt,
      blocks: [],
    });
  });

  it('should update a card name', async () => {
    const createdAt = new Date();

    cardsServiceMock.update.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Обновлённая',
      title: null,
      subtitle: null,
      avatarKey: null,
      createdAt,
    });

    const result = await controller.update('card-id', {
      name: 'Обновлённая',
    });

    expect(cardsServiceMock.update).toHaveBeenCalledWith('user-id', 'card-id', {
      name: 'Обновлённая',
    });

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Обновлённая',
      title: null,
      subtitle: null,
      avatarUrl: null,
      createdAt,
    });
  });

  it('should update a card profile', async () => {
    const createdAt = new Date();

    cardsServiceMock.updateProfile.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Основная карточка',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarKey: null,
      createdAt,
    });

    const dto = {
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
    };

    const result = await controller.updateProfile('card-id', dto);

    expect(cardsServiceMock.updateProfile).toHaveBeenCalledWith(
      'card-id',
      'user-id',
      dto,
    );

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Основная карточка',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarUrl: null,
      createdAt,
    });
  });

  it('should clear a card profile field', async () => {
    const createdAt = new Date();

    cardsServiceMock.updateProfile.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Основная карточка',
      title: null,
      subtitle: 'Руководитель агентства',
      avatarKey: null,
      createdAt,
    });

    const result = await controller.updateProfile('card-id', {
      title: '',
    });

    expect(cardsServiceMock.updateProfile).toHaveBeenCalledWith(
      'card-id',
      'user-id',
      {
        title: '',
      },
    );

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Основная карточка',
      title: null,
      subtitle: 'Руководитель агентства',
      avatarUrl: null,
      createdAt,
    });
  });

  it('should remove a card', async () => {
    cardsServiceMock.remove.mockResolvedValue(undefined);

    const result = await controller.remove('card-id');

    expect(cardsServiceMock.remove).toHaveBeenCalledWith('user-id', 'card-id');

    expect(result).toBeUndefined();
  });

  it('should update a card avatar', async () => {
    const createdAt = new Date();
    const buffer = Buffer.from('image');

    cardsServiceMock.updateAvatar.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Основная карточка',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarKey: 'avatars/card-id/avatar.webp',
      createdAt,
    });

    storageServiceMock.getPublicUrl.mockReturnValue(
      'http://localhost:9000/linker/avatars/card-id/avatar.webp',
    );

    const result = await controller.updateAvatar('card-id', {
      buffer,
    } as Express.Multer.File);

    expect(cardsServiceMock.updateAvatar).toHaveBeenCalledWith(
      'card-id',
      'user-id',
      buffer,
    );

    expect(storageServiceMock.getPublicUrl).toHaveBeenCalledWith(
      'avatars/card-id/avatar.webp',
    );

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Основная карточка',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarUrl: 'http://localhost:9000/linker/avatars/card-id/avatar.webp',
      createdAt,
    });
  });

  it('should remove a card avatar', async () => {
    const createdAt = new Date();

    cardsServiceMock.removeAvatar.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Основная карточка',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarKey: null,
      createdAt,
    });

    const result = await controller.removeAvatar('card-id');

    expect(cardsServiceMock.removeAvatar).toHaveBeenCalledWith(
      'card-id',
      'user-id',
    );

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Основная карточка',
      title: 'Максим Иванов',
      subtitle: 'Руководитель агентства',
      avatarUrl: null,
      createdAt,
    });
  });
});
