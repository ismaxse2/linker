import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../app.module';
import { setupApp } from '../app.setup';
import { PasswordHasherService } from '../auth/password/password-hasher.service';
import { TokenService } from '../auth/token/token.service';
import {
  ButtonType,
  DividerBlockVariant,
  TextBlockVariant,
} from './entities/card-block-data.types';
import { CardBlockType } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

const throttlerGuardMock = {
  canActivate: jest.fn(() => true),
};

describe('Card blocks (integration)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;
  let passwordHasherService: PasswordHasherService;
  let tokenService: TokenService;

  const testRunId = randomUUID();

  const firstUserData = {
    email: `blocks-first-${testRunId}@example.com`,
    password: 'StrongPassword123!',
  };

  const secondUserData = {
    email: `blocks-second-${testRunId}@example.com`,
    password: 'StrongPassword123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue(throttlerGuardMock)
      .compile();

    app = moduleFixture.createNestApplication();

    setupApp(app);

    await app.init();

    prismaService = app.get(PrismaService);
    passwordHasherService = app.get(PasswordHasherService);
    tokenService = app.get(TokenService);

    await deleteUserByEmail(firstUserData.email);
    await deleteUserByEmail(secondUserData.email);
  });

  afterAll(async () => {
    await deleteUserByEmail(firstUserData.email);
    await deleteUserByEmail(secondUserData.email);

    await app.close();
  });

  it('should reject blocks route without access token', async () => {
    const response = await request(app.getHttpServer()).get(
      `/cards/${randomUUID()}/blocks`,
    );

    expect(response.status).toBe(401);
  });

  it('should create a block in authenticated user card', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.TEXT,
          data: {
            text: 'Обо мне',
            variant: TextBlockVariant.BODY,
          },
        });

      expect(response.status).toBe(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Обо мне',
          variant: TextBlockVariant.BODY,
        },
      });

      const responseBody = response.body as {
        id: string;
      };

      const storedBlock = await prismaService.cardBlock.findUniqueOrThrow({
        where: {
          id: responseBody.id,
        },
      });

      expect(storedBlock.cardId).toBe(card.id);
      expect(storedBlock.position).toBe(0);
      expect(storedBlock.type).toBe(CardBlockType.TEXT);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should append new blocks to the end', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const firstResponse = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.TEXT,
          data: {
            text: 'Первый блок',
            variant: TextBlockVariant.BODY,
          },
        });

      const secondResponse = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.DIVIDER,
          data: {
            variant: DividerBlockVariant.LINE,
          },
        });

      expect(firstResponse.status).toBe(201);
      expect(secondResponse.status).toBe(201);

      expect(firstResponse.body).toEqual(
        expect.objectContaining({
          position: 0,
        }),
      );

      expect(secondResponse.body).toEqual(
        expect.objectContaining({
          position: 1,
        }),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should return card blocks ordered by position', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    await prismaService.cardBlock.createMany({
      data: [
        {
          cardId: card.id,
          type: CardBlockType.TEXT,
          position: 1,
          data: {
            text: 'Второй',
            variant: TextBlockVariant.BODY,
          },
        },
        {
          cardId: card.id,
          type: CardBlockType.TEXT,
          position: 0,
          data: {
            text: 'Первый',
            variant: TextBlockVariant.BODY,
          },
        },
      ],
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .get(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);

      const responseBody = response.body as Array<{
        id: string;
        cardId: string;
        type: CardBlockType;
        position: number;
        data: {
          text: string;
          variant: TextBlockVariant;
        };
      }>;

      expect(responseBody).toHaveLength(2);

      expect(responseBody[0]).toEqual(
        expect.objectContaining({
          position: 0,
          data: {
            text: 'Первый',
            variant: TextBlockVariant.BODY,
          },
        }),
      );

      expect(responseBody[1]).toEqual(
        expect.objectContaining({
          position: 1,
          data: {
            text: 'Второй',
            variant: TextBlockVariant.BODY,
          },
        }),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should return one block from authenticated user card', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const block = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Обо мне',
          variant: TextBlockVariant.HEADING,
        },
      },
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .get(`/cards/${card.id}/blocks/${block.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        id: block.id,
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Обо мне',
          variant: TextBlockVariant.HEADING,
        },
      });
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject access to another user card blocks', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const secondUser = await createUser(
      secondUserData.email,
      secondUserData.password,
    );

    const secondUserCard = await createCard(secondUser.id, 'Чужая карточка');

    const firstUserAccessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .get(`/cards/${secondUserCard.id}/blocks`)
        .set('Authorization', `Bearer ${firstUserAccessToken}`);

      expect(response.status).toBe(404);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 404,
          message: 'Card not found',
        }),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
      await deleteUserByEmail(secondUserData.email);
    }
  });

  it('should reject creating block in another user card', async () => {
    const firstUser = await createUser(
      firstUserData.email,
      firstUserData.password,
    );

    const secondUser = await createUser(
      secondUserData.email,
      secondUserData.password,
    );

    const secondUserCard = await createCard(secondUser.id, 'Чужая карточка');

    const firstUserAccessToken = await tokenService.createAccessToken(
      firstUser.id,
      firstUser.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${secondUserCard.id}/blocks`)
        .set('Authorization', `Bearer ${firstUserAccessToken}`)
        .send({
          type: CardBlockType.TEXT,
          data: {
            text: 'Чужой блок',
            variant: TextBlockVariant.BODY,
          },
        });

      expect(response.status).toBe(404);

      expect(response.body).toEqual(
        expect.objectContaining({
          message: 'Card not found',
        }),
      );

      const blocks = await prismaService.cardBlock.findMany({
        where: {
          cardId: secondUserCard.id,
        },
      });

      expect(blocks).toHaveLength(0);
    } finally {
      await deleteUserByEmail(firstUserData.email);
      await deleteUserByEmail(secondUserData.email);
    }
  });

  it('should update block data', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const block = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Старый текст',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .patch(`/cards/${card.id}/blocks/${block.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.TEXT,
          data: {
            text: 'Новый текст',
            variant: TextBlockVariant.HEADING,
          },
        });

      expect(response.status).toBe(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: block.id,
          data: {
            text: 'Новый текст',
            variant: TextBlockVariant.HEADING,
          },
        }),
      );

      const updatedBlock = await prismaService.cardBlock.findUniqueOrThrow({
        where: {
          id: block.id,
        },
      });

      expect(updatedBlock.data).toEqual({
        text: 'Новый текст',
        variant: TextBlockVariant.HEADING,
      });
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject changing block type', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const block = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Текст',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .patch(`/cards/${card.id}/blocks/${block.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.DIVIDER,
          data: {
            variant: DividerBlockVariant.LINE,
          },
        });

      expect(response.status).toBe(400);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 400,
          message: 'Block type cannot be changed',
        }),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should move a block and persist normalized positions', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const firstBlock = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Первый',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const secondBlock = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.DIVIDER,
        position: 1,
        data: {
          variant: DividerBlockVariant.LINE,
        },
      },
    });

    const thirdBlock = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 2,
        data: {
          text: 'Третий',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .patch(`/cards/${card.id}/blocks/${thirdBlock.id}/position`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          position: 0,
        });

      expect(response.status).toBe(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: thirdBlock.id,
          position: 0,
        }),
      );

      const blocks = await prismaService.cardBlock.findMany({
        where: {
          cardId: card.id,
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(blocks.map((item) => item.id)).toEqual([
        thirdBlock.id,
        firstBlock.id,
        secondBlock.id,
      ]);

      expect(blocks.map((item) => item.position)).toEqual([0, 1, 2]);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should delete block and normalize remaining positions', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const firstBlock = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Первый',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const secondBlock = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.DIVIDER,
        position: 1,
        data: {
          variant: DividerBlockVariant.LINE,
        },
      },
    });

    const thirdBlock = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 2,
        data: {
          text: 'Третий',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .delete(`/cards/${card.id}/blocks/${secondBlock.id}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);

      const removedBlock = await prismaService.cardBlock.findUnique({
        where: {
          id: secondBlock.id,
        },
      });

      expect(removedBlock).toBeNull();

      const blocks = await prismaService.cardBlock.findMany({
        where: {
          cardId: card.id,
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(blocks.map((item) => item.id)).toEqual([
        firstBlock.id,
        thirdBlock.id,
      ]);

      expect(blocks.map((item) => item.position)).toEqual([0, 1]);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject invalid text block data', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.TEXT,
          data: {
            text: '',
            variant: TextBlockVariant.BODY,
          },
        });

      expect(response.status).toBe(400);

      const blocks = await prismaService.cardBlock.findMany({
        where: {
          cardId: card.id,
        },
      });

      expect(blocks).toHaveLength(0);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject negative block position', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const block = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Текст',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .patch(`/cards/${card.id}/blocks/${block.id}/position`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          position: -1,
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should delete blocks when card is deleted', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Основная карточка');

    const block = await prismaService.cardBlock.create({
      data: {
        cardId: card.id,
        type: CardBlockType.TEXT,
        position: 0,
        data: {
          text: 'Удаляемый блок',
          variant: TextBlockVariant.BODY,
        },
      },
    });

    await prismaService.card.delete({
      where: {
        id: card.id,
      },
    });

    const deletedBlock = await prismaService.cardBlock.findUnique({
      where: {
        id: block.id,
      },
    });

    expect(deletedBlock).toBeNull();

    await deleteUserByEmail(firstUserData.email);
  });

  it('should create parallel blocks with unique sequential positions', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка с параллельными блоками');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const requests = Array.from({ length: 10 }, (_, index) =>
        request(app.getHttpServer())
          .post(`/cards/${card.id}/blocks`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            type: CardBlockType.TEXT,
            data: {
              text: `Параллельный блок ${index + 1}`,
              variant: TextBlockVariant.BODY,
            },
          }),
      );

      const responses = await Promise.all(requests);

      expect(responses.map((response) => response.status)).toEqual(
        Array.from({ length: 10 }, () => 201),
      );

      const storedBlocks = await prismaService.cardBlock.findMany({
        where: {
          cardId: card.id,
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(storedBlocks).toHaveLength(10);

      expect(storedBlocks.map((block) => block.position)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);

      expect(new Set(storedBlocks.map((block) => block.position)).size).toBe(
        10,
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should enforce block limit during parallel creation', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка с лимитом блоков');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      await prismaService.cardBlock.createMany({
        data: Array.from({ length: 49 }, (_, position) => ({
          cardId: card.id,
          type: CardBlockType.TEXT,
          position,
          data: {
            text: `Существующий блок ${position + 1}`,
            variant: TextBlockVariant.BODY,
          },
        })),
      });

      const responses = await Promise.all(
        Array.from({ length: 5 }, (_, index) =>
          request(app.getHttpServer())
            .post(`/cards/${card.id}/blocks`)
            .set('Authorization', `Bearer ${accessToken}`)
            .send({
              type: CardBlockType.TEXT,
              data: {
                text: `Новый блок ${index + 1}`,
                variant: TextBlockVariant.BODY,
              },
            }),
        ),
      );

      const statuses = responses
        .map((response) => response.status)
        .sort((first, second) => first - second);

      expect(statuses).toEqual([201, 409, 409, 409, 409]);

      const storedBlocks = await prismaService.cardBlock.findMany({
        where: {
          cardId: card.id,
        },
        orderBy: {
          position: 'asc',
        },
      });

      expect(storedBlocks).toHaveLength(50);

      expect(storedBlocks.map((block) => block.position)).toEqual(
        Array.from({ length: 50 }, (_, position) => position),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should create email button with optional message', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка с email-кнопкой');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.BUTTON,
          data: {
            buttonType: ButtonType.EMAIL,
            title: 'Написать мне',
            value: 'contact@example.com',
            message: 'Здравствуйте! Хочу обсудить сотрудничество.',
          },
        });

      expect(response.status).toBe(201);

      expect(response.body).toEqual(
        expect.objectContaining({
          type: CardBlockType.BUTTON,
          data: {
            buttonType: ButtonType.EMAIL,
            title: 'Написать мне',
            value: 'contact@example.com',
            message: 'Здравствуйте! Хочу обсудить сотрудничество.',
          },
        }),
      );
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject email button with invalid email address', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.BUTTON,
          data: {
            buttonType: ButtonType.EMAIL,
            title: 'Написать',
            value: 'not-an-email',
          },
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject message for URL button', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.BUTTON,
          data: {
            buttonType: ButtonType.URL,
            title: 'Открыть сайт',
            value: 'https://example.com',
            message: 'Это поле нельзя передавать',
          },
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject message for phone button', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.BUTTON,
          data: {
            buttonType: ButtonType.PHONE,
            title: 'Позвонить',
            value: '+7 999 123-45-67',
            message: 'Это поле нельзя передавать',
          },
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject URL button without HTTP protocol', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.BUTTON,
          data: {
            buttonType: ButtonType.URL,
            title: 'Открыть сайт',
            value: 'example.com',
          },
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should require text for LINE_WITH_TEXT divider', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.DIVIDER,
          data: {
            variant: DividerBlockVariant.LINE_WITH_TEXT,
          },
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
  });

  it('should reject text for LINE divider', async () => {
    const user = await createUser(firstUserData.email, firstUserData.password);

    const card = await createCard(user.id, 'Карточка');

    const accessToken = await tokenService.createAccessToken(
      user.id,
      user.email,
    );

    try {
      const response = await request(app.getHttpServer())
        .post(`/cards/${card.id}/blocks`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: CardBlockType.DIVIDER,
          data: {
            variant: DividerBlockVariant.LINE,
            text: 'Лишний текст',
          },
        });

      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(firstUserData.email);
    }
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

  async function createCard(userId: string, name: string) {
    return prismaService.card.create({
      data: {
        publicId: createPublicId(),
        userId,
        name,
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
