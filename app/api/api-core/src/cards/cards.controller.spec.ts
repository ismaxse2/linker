import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';

import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';

describe('CardsController', () => {
  let controller: CardsController;

  const cardsServiceMock: Pick<
    jest.Mocked<CardsService>,
    'create' | 'findAll' | 'findOne' | 'findByPublicId' | 'update' | 'remove'
  > = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByPublicId: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CardsController],
      providers: [
        {
          provide: CardsService,
          useValue: cardsServiceMock,
        },
      ],
    }).compile();

    controller = module.get<CardsController>(CardsController);

    cardsServiceMock.create.mockReset();
    cardsServiceMock.findAll.mockReset();
    cardsServiceMock.findOne.mockReset();
    cardsServiceMock.findByPublicId.mockReset();
    cardsServiceMock.update.mockReset();
    cardsServiceMock.remove.mockReset();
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
        createdAt,
      },
      {
        id: 'card-2',
        publicId: 'public-2',
        userId: 'user-id',
        name: 'Вторая',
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
        createdAt,
      },
      {
        id: 'card-2',
        publicId: 'public-2',
        name: 'Вторая',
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
      createdAt,
    });

    const result = await controller.findOne('card-id');

    expect(cardsServiceMock.findOne).toHaveBeenCalledWith('user-id', 'card-id');

    expect(result).toEqual({
      id: 'card-id',
      publicId: 'public-id',
      name: 'Первая',
      createdAt,
    });
  });

  it('should return a public card', async () => {
    const createdAt = new Date();

    cardsServiceMock.findByPublicId.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Первая',
      createdAt,
    });

    const result = await controller.findByPublicId('public-id');

    expect(cardsServiceMock.findByPublicId).toHaveBeenCalledWith('public-id');

    expect(result).toEqual({
      publicId: 'public-id',
      name: 'Первая',
      createdAt,
    });
  });

  it('should update a card', async () => {
    const createdAt = new Date();

    cardsServiceMock.update.mockResolvedValue({
      id: 'card-id',
      publicId: 'public-id',
      userId: 'user-id',
      name: 'Обновлённая',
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
      createdAt,
    });
  });

  it('should remove a card', async () => {
    cardsServiceMock.remove.mockResolvedValue(undefined);

    const result = await controller.remove('card-id');

    expect(cardsServiceMock.remove).toHaveBeenCalledWith('user-id', 'card-id');

    expect(result).toBeUndefined();
  });
});
