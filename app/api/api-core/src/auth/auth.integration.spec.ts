import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request, { Response as SupertestResponse } from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../app.module';
import { setupApp } from '../app.setup';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { SessionService } from './session/session.service';
import { MailService } from '../mail/mail.service';

type LoginResponse = {
  requiresTwoFactor: false;
  accessToken: string;
};

type RefreshResponse = {
  accessToken: string;
};

type SendMailOptions = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

const sendMailMock = jest.fn<(options: SendMailOptions) => Promise<void>>();

sendMailMock.mockResolvedValue(undefined);

const mailServiceMock = {
  sendMail: sendMailMock,
};

describe('Auth (integration)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;
  let passwordHasherService: PasswordHasherService;
  let sessionService: SessionService;
  let authenticatedLoginResponse: SupertestResponse;

  const testUser = {
    email: 'auth-e2e@example.com',
    password: 'StrongPassword123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue(mailServiceMock)
      .compile();

    app = moduleFixture.createNestApplication();

    setupApp(app);

    await app.init();

    prismaService = app.get(PrismaService);
    passwordHasherService = app.get(PasswordHasherService);
    sessionService = app.get(SessionService);

    await deleteTestUser();

    const passwordHash = await passwordHasherService.hash(testUser.password);

    await prismaService.user.create({
      data: {
        email: testUser.email,
        passwordHash,
        twoFactorEnabled: false,
      },
    });
  });

  afterAll(async () => {
    await deleteTestUser();
    await app.close();
  });

  describe('POST /auth/login', () => {
    it('should authenticate user and set refresh and CSRF cookies', async () => {
      const response = await login();

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        requiresTwoFactor: false,
        accessToken: expect.any(String),
      });

      const cookies = getResponseCookies(response.headers);

      expect(cookies.some((cookie) => cookie.startsWith('refreshToken='))).toBe(
        true,
      );

      expect(cookies.some((cookie) => cookie.startsWith('csrfToken='))).toBe(
        true,
      );

      const refreshCookie = cookies.find((cookie) =>
        cookie.startsWith('refreshToken='),
      );

      const csrfCookie = cookies.find((cookie) =>
        cookie.startsWith('csrfToken='),
      );

      expect(refreshCookie).toContain('HttpOnly');
      expect(csrfCookie).not.toContain('HttpOnly');
    });

    it('should reject invalid password', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword123!',
        });

      expect(response.status).toBe(401);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 401,
          message: 'Invalid email or password',
        }),
      );
    });
  });

  describe('authenticated session', () => {
    beforeAll(async () => {
      authenticatedLoginResponse = await login();

      expect(authenticatedLoginResponse.status).toBe(200);
    });

    it('should refresh access token with valid CSRF token', async () => {
      const cookies = getResponseCookies(authenticatedLoginResponse.headers);

      const cookieHeader = createCookieHeader(cookies);

      const csrfToken = extractCookieValue(cookies, 'csrfToken');

      const response = await request(app.getHttpServer())
        .post('/auth/refresh')
        .set('Cookie', cookieHeader)
        .set('X-CSRF-Token', csrfToken);

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        accessToken: expect.any(String),
      });

      const body = response.body as RefreshResponse;

      expect(typeof body.accessToken).toBe('string');
      expect(body.accessToken.length).toBeGreaterThan(0);
    });

    it('should reject refresh request without CSRF header', async () => {
      const cookies = getResponseCookies(authenticatedLoginResponse.headers);

      const cookieHeader = createCookieHeader(cookies);

      const response = await request(app.getHttpServer())
        .post('/auth/refresh')
        .set('Cookie', cookieHeader);

      expect(response.status).toBe(403);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 403,
          message: 'Invalid CSRF token',
        }),
      );
    });

    it('should reject refresh request with invalid CSRF token', async () => {
      const cookies = getResponseCookies(authenticatedLoginResponse.headers);

      const cookieHeader = createCookieHeader(cookies);

      const response = await request(app.getHttpServer())
        .post('/auth/refresh')
        .set('Cookie', cookieHeader)
        .set('X-CSRF-Token', 'invalid-csrf-token');

      expect(response.status).toBe(403);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 403,
          message: 'Invalid CSRF token',
        }),
      );
    });

    it('should return current authenticated user', async () => {
      const body = authenticatedLoginResponse.body as LoginResponse;

      expect(body.accessToken).toEqual(expect.any(String));

      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${body.accessToken}`);

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        id: expect.any(String),
        email: testUser.email,
      });
    });

    it('should revoke refresh session after logout', async () => {
      const logoutLoginResponse = await login();

      expect(logoutLoginResponse.status).toBe(200);

      const cookies = getResponseCookies(logoutLoginResponse.headers);

      const cookieHeader = createCookieHeader(cookies);

      const csrfToken = extractCookieValue(cookies, 'csrfToken');

      const logoutResponse = await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Cookie', cookieHeader)
        .set('X-CSRF-Token', csrfToken);

      expect(logoutResponse.status).toBe(204);

      const clearedCookies = getResponseCookies(logoutResponse.headers);

      expect(
        clearedCookies.some((cookie) => cookie.startsWith('refreshToken=;')),
      ).toBe(true);

      expect(
        clearedCookies.some((cookie) => cookie.startsWith('csrfToken=;')),
      ).toBe(true);

      const refreshResponse = await request(app.getHttpServer())
        .post('/auth/refresh')
        .set('Cookie', cookieHeader)
        .set('X-CSRF-Token', csrfToken);

      expect(refreshResponse.status).toBe(401);
    });
  });

  describe('two-factor authentication', () => {
    it('should complete login using email OTP', async () => {
      await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: true,
        },
      });

      mailServiceMock.sendMail.mockClear();

      try {
        const loginResponse = await login();

        expect(loginResponse.status).toBe(200);

        expect(loginResponse.body).toEqual({
          requiresTwoFactor: true,
          challengeId: expect.any(String),
        });

        const loginCookies = getResponseCookies(loginResponse.headers);

        expect(
          loginCookies.some((cookie) => cookie.startsWith('refreshToken=')),
        ).toBe(false);

        expect(
          loginCookies.some((cookie) => cookie.startsWith('csrfToken=')),
        ).toBe(false);

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
          expect.objectContaining({
            to: testUser.email,
            subject: expect.any(String),
            text: expect.any(String),
            html: expect.any(String),
          }),
        );

        const firstMailCall = mailServiceMock.sendMail.mock.calls[0];

        if (!firstMailCall) {
          throw new Error('Two-factor authentication email was not sent');
        }

        const sentMail = firstMailCall[0];

        const codeMatch = sentMail.text.match(/\b\d{6}\b/);

        if (!codeMatch) {
          throw new Error(
            'Two-factor authentication code was not found in email',
          );
        }

        const generatedCode = codeMatch[0];

        const loginBody = loginResponse.body as {
          requiresTwoFactor: true;
          challengeId: string;
        };

        const verifyResponse = await request(app.getHttpServer())
          .post('/auth/login/2fa/verify')
          .send({
            challengeId: loginBody.challengeId,
            code: generatedCode,
          });

        expect(verifyResponse.status).toBe(200);

        expect(verifyResponse.body).toEqual({
          accessToken: expect.any(String),
        });

        const cookies = getResponseCookies(verifyResponse.headers);

        expect(
          cookies.some((cookie) => cookie.startsWith('refreshToken=')),
        ).toBe(true);

        expect(cookies.some((cookie) => cookie.startsWith('csrfToken='))).toBe(
          true,
        );

        const verifyBody = verifyResponse.body as {
          accessToken: string;
        };

        const meResponse = await request(app.getHttpServer())
          .get('/auth/me')
          .set('Authorization', `Bearer ${verifyBody.accessToken}`);

        expect(meResponse.status).toBe(200);

        expect(meResponse.body).toEqual({
          id: expect.any(String),
          email: testUser.email,
        });

        const repeatedVerifyResponse = await request(app.getHttpServer())
          .post('/auth/login/2fa/verify')
          .send({
            challengeId: loginBody.challengeId,
            code: generatedCode,
          });

        expect(repeatedVerifyResponse.status).toBe(401);
      } finally {
        await prismaService.user.update({
          where: {
            email: testUser.email,
          },
          data: {
            twoFactorEnabled: false,
          },
        });
      }
    });
  });

  describe('two-factor settings', () => {
    it('should enable and disable two-factor authentication', async () => {
      await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      const loginBody = authenticatedLoginResponse.body as LoginResponse;

      expect(loginBody.accessToken).toEqual(expect.any(String));

      mailServiceMock.sendMail.mockClear();

      const enableStartResponse = await request(app.getHttpServer())
        .post('/auth/2fa/enable/start')
        .set('Authorization', `Bearer ${loginBody.accessToken}`);

      expect(enableStartResponse.status).toBe(200);

      expect(enableStartResponse.body).toEqual({
        challengeId: expect.any(String),
      });

      expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

      const enableCode = extractOtpFromLastMail();

      const enableBody = enableStartResponse.body as {
        challengeId: string;
      };

      const enableConfirmResponse = await request(app.getHttpServer())
        .post('/auth/2fa/enable/confirm')
        .set('Authorization', `Bearer ${loginBody.accessToken}`)
        .send({
          challengeId: enableBody.challengeId,
          code: enableCode,
        });

      expect(enableConfirmResponse.status).toBe(204);

      const enabledUser = await prismaService.user.findUniqueOrThrow({
        where: {
          email: testUser.email,
        },
      });

      expect(enabledUser.twoFactorEnabled).toBe(true);

      mailServiceMock.sendMail.mockClear();

      const disableStartResponse = await request(app.getHttpServer())
        .post('/auth/2fa/disable/start')
        .set('Authorization', `Bearer ${loginBody.accessToken}`);

      expect(disableStartResponse.status).toBe(200);

      expect(disableStartResponse.body).toEqual({
        challengeId: expect.any(String),
      });

      expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

      const disableCode = extractOtpFromLastMail();

      const disableBody = disableStartResponse.body as {
        challengeId: string;
      };

      const disableConfirmResponse = await request(app.getHttpServer())
        .post('/auth/2fa/disable/confirm')
        .set('Authorization', `Bearer ${loginBody.accessToken}`)
        .send({
          challengeId: disableBody.challengeId,
          code: disableCode,
        });

      expect(disableConfirmResponse.status).toBe(204);

      const disabledUser = await prismaService.user.findUniqueOrThrow({
        where: {
          email: testUser.email,
        },
      });

      expect(disabledUser.twoFactorEnabled).toBe(false);
    });
  });

  async function login(): Promise<SupertestResponse> {
    return request(app.getHttpServer()).post('/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });
  }

  async function deleteTestUser(): Promise<void> {
    const user = await prismaService.user.findUnique({
      where: {
        email: testUser.email,
      },
    });

    if (user === null) {
      return;
    }

    await sessionService.deleteAllByUserId(user.id);

    await prismaService.user.delete({
      where: {
        id: user.id,
      },
    });
  }
});

function extractOtpFromLastMail(): string {
  const calls = mailServiceMock.sendMail.mock.calls;
  const lastCall = calls.at(-1);

  if (!lastCall) {
    throw new Error('Email was not sent');
  }

  const [mail] = lastCall;

  const codeMatch = mail.text.match(/\b\d{6}\b/);

  if (!codeMatch) {
    throw new Error('OTP code was not found in email');
  }

  return codeMatch[0];
}

function getResponseCookies(headers: Record<string, unknown>): string[] {
  const setCookie = headers['set-cookie'];

  if (typeof setCookie === 'string') {
    return [setCookie];
  }

  if (
    Array.isArray(setCookie) &&
    setCookie.every((value): value is string => typeof value === 'string')
  ) {
    return setCookie;
  }

  return [];
}

function createCookieHeader(cookies: string[]): string {
  return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
}

function extractCookieValue(cookies: string[], cookieName: string): string {
  const cookie = cookies.find((value) => value.startsWith(`${cookieName}=`));

  if (!cookie) {
    throw new Error(`Cookie "${cookieName}" was not found`);
  }

  const cookiePair = cookie.split(';')[0];
  const separatorIndex = cookiePair.indexOf('=');

  if (separatorIndex === -1) {
    throw new Error(`Cookie "${cookieName}" has invalid format`);
  }

  return cookiePair.slice(separatorIndex + 1);
}
