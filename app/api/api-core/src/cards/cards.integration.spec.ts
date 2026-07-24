import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';

import { AppModule } from '../app.module';
import { setupApp } from '../app.setup';
import { PasswordHasherService } from '../auth/password/password-hasher.service';
import { TokenService } from '../auth/token/token.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

const throttlerGuardMock = {
  canActivate: jest.fn(() => true),
};

const storageServiceMock = {
  upload: jest.fn(),
  remove: jest.fn(),
  getPublicUrl: jest.fn<(key: string) => string>(),
};

describe('Cards (integration)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;
  let passwordHasherService: PasswordHasherService;
  let tokenService: TokenService;

  const testRunId = randomUUID();

  const firstUserData = {
    email: `cards-first-${testRunId}@example.com`,
    password: 'StrongPassword123!',
  };

  const secondUserData = {
    email: `cards-second-${testRunId}@example.com`,
    password: 'StrongPassword123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(StorageService)
      .useValue(storageServiceMock)
      .overrideGuard(ThrottlerGuard)
      .useValue(throttlerGuardMock)
      .compile();

    app = moduleFixture.createNestApplication();

    setupApp(app);

    await app.init();

    prismaService = app.get(PrismaService);
    passwordHasherService = app.get(PasswordHasherService);
    tokenService = app.get(TokenService);

    storageServiceMock.getPublicUrl.mockImplementation(
      (key: string) => `http://storage.test/${key}`,
    );

    await deleteUserByEmail(firstUserData.email);
    await deleteUserByEmail(secondUserData.email);
  });

  afterAll(async () => {
    await deleteUserByEmail(firstUserData.email);
    await deleteUserByEmail(secondUserData.email);

    await app.close();
  });

  it('should reject protected cards route without access token', async () => {
    const response = await request(app.getHttpServer()).get('/cards');

    expect(response.status).toBe(401);
  });

  it('should create card for authenticated user', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const accessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post('/cards')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Основная карточка',
        });

      expect(response.status).toBe(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        publicId: expect.any(String),
        name: 'Основная карточка',
        title: null,
        subtitle: null,
        avatarUrl: null,
        createdAt: expect.any(String),
      });

      const responseBody = response.body as {
        id: string;
        publicId: string;
      };

      const createdCard = await prismaService.card.findUniqueOrThrow({
        where: {
          id: responseBody.id,
        },
      });

      expect(createdCard.userId).toBe(firstUser.id);

      expect(createdCard.publicId).toBe(responseBody.publicId);

      expect(createdCard.name).toBe('Основная карточка');
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should return only cards belonging to authenticated user', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const secondUser = await createUser(
      secondUserData.email,
      secondUserData.password,
    );

    await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Первая карточка',
      },
    });

    await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Вторая карточка',
      },
    });

    await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: secondUser.id,
        name: 'Чужая карточка',
      },
    });

    const accessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .get('/cards')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);

      expect(response.body).toHaveLength(2);

      expect(response.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'Первая карточка',
          }),
          expect.objectContaining({
            name: 'Вторая карточка',
          }),
        ]),
      );

      expect(response.body).not.toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: 'Чужая карточка',
          }),
        ]),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);

      await deleteUserByEmail(secondUserData.email);
    }
  });

  it('should return authenticated user card by id', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const card = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Моя карточка',
        title: 'Максим Иванов',
        subtitle: 'Разработчик',
      },
    });

    const accessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .get(`/cards/${card.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        id: card.id,
        publicId: card.publicId,
        name: 'Моя карточка',
        title: 'Максим Иванов',
        subtitle: 'Разработчик',
        avatarUrl: null,
        createdAt: card.createdAt.toISOString(),
      });
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject reading another user card', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const secondUser = await createUser(
      secondUserData.email,
      secondUserData.password,
    );

    const secondUserCard = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: secondUser.id,
        name: 'Чужая карточка',
      },
    });

    const firstUserAccessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .get(`/cards/${secondUserCard.id}`)
        .set('Authorization', `Bearer ${firstUserAccessToken}`);

      expect(response.status).toBe(403);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 403,
          message: 'You do not have permission to view this card',
        }),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);

      await deleteUserByEmail(secondUserData.email);
    }
  });

  it('should update authenticated user card', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const card = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Старое название',
      },
    });

    const accessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .patch(`/cards/${card.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Новое название',
        });

      expect(response.status).toBe(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: card.id,
          name: 'Новое название',
        }),
      );

      const updatedCard = await prismaService.card.findUniqueOrThrow({
        where: {
          id: card.id,
        },
      });

      expect(updatedCard.name).toBe('Новое название');
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject updating another user card', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const secondUser = await createUser(
      secondUserData.email,
      secondUserData.password,
    );

    const secondUserCard = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: secondUser.id,
        name: 'Исходное название',
      },
    });

    const firstUserAccessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .patch(`/cards/${secondUserCard.id}`)
        .set('Authorization', `Bearer ${firstUserAccessToken}`)
        .send({
          name: 'Новое название',
        });

      expect(response.status).toBe(403);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 403,
          message: 'You do not have permission to update this card',
        }),
      );

      const unchangedCard = await prismaService.card.findUniqueOrThrow({
        where: {
          id: secondUserCard.id,
        },
      });

      expect(unchangedCard.name).toBe('Исходное название');
    } finally {
      await deleteUserByEmail(firstUserData.email);

      await deleteUserByEmail(secondUserData.email);
    }
  });

  it('should delete authenticated user card', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const card = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Карточка для удаления',
      },
    });

    const accessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .delete(`/cards/${card.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);

      const deletedCard = await prismaService.card.findUnique({
        where: {
          id: card.id,
        },
      });

      expect(deletedCard).toBeNull();
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject deleting another user card', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const secondUser = await createUser(
      secondUserData.email,
      secondUserData.password,
    );

    const secondUserCard = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: secondUser.id,
        name: 'Чужая карточка',
      },
    });

    const firstUserAccessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .delete(`/cards/${secondUserCard.id}`)
        .set('Authorization', `Bearer ${firstUserAccessToken}`);

      expect(response.status).toBe(403);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 403,
          message: 'You do not have permission to remove this card',
        }),
      );

      const existingCard = await prismaService.card.findUnique({
        where: {
          id: secondUserCard.id,
        },
      });

      expect(existingCard).not.toBeNull();
    } finally {
      await deleteUserByEmail(firstUserData.email);

      await deleteUserByEmail(secondUserData.email);
    }
  });

  it('should return public card without authentication', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const card = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Публичная карточка',
        title: 'Максим Иванов',
        subtitle: 'Руководитель агентства',
      },
    });

    try {
      const response = await request(app.getHttpServer()).get(
        `/cards/public/${card.publicId}`,
      );

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        publicId: card.publicId,
        name: 'Публичная карточка',
        title: 'Максим Иванов',
        subtitle: 'Руководитель агентства',
        avatarUrl: null,
        createdAt: card.createdAt.toISOString(),
        blocks: [],
      });
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should return 404 for unknown public card', async () => {
    const response = await request(app.getHttpServer()).get(
      `/cards/public/${createPublicId()}`,
    );

    expect(response.status).toBe(404);

    expect(response.body).toEqual(
      expect.objectContaining({
        statusCode: 404,
        message: 'Card not found',
      }),
    );
  });

  it('should delete user cards when user is deleted', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const card = await prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId: firstUser.id,
        name: 'Каскадное удаление',
      },
    });

    await prismaService.user.delete({
      where: {
        id: firstUser.id,
      },
    });

    const deletedCard = await prismaService.card.findUnique({
      where: {
        id: card.id,
      },
    });

    expect(deletedCard).toBeNull();
  });

  async function createUser(email: string, password: string) {
    await deleteUserByEmail(email);

    const passwordHash = await passwordHasherService.hash(password);

    return prismaService.user.create({
      data: {
        email,
        passwordHash,
        twoFactorEnabled: false,
      },
    });
  }

  async function deleteUserByEmail(email: string): Promise<void> {
    await prismaService.user.deleteMany({
      where: {
        email,
      },
    });
  }

  function createPublicId(): string {
    return randomUUID().replaceAll('-', '');
  }
});
