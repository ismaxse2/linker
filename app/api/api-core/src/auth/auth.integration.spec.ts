import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request, { Response as SupertestResponse } from 'supertest';
import { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';

import { AppModule } from '../app.module';
import { setupApp } from '../app.setup';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { SessionService } from './session/session.service';
import { MailService } from '../mail/mail.service';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RedisService } from '../redis/redis.service';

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

const throttlerGuardMock = {
  canActivate: jest.fn(() => true),
};

describe('Auth (integration)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;
  let passwordHasherService: PasswordHasherService;
  let sessionService: SessionService;
  let authenticatedLoginResponse: SupertestResponse;
  let authService: AuthService;
  let redisService: RedisService;

  const testUser = {
    email: 'auth-e2e@example.com',
    password: 'StrongPassword123!',
  };

  const testRunId = randomUUID();

  const registrationUser = {
    email: `registration-${testRunId}@example.com`,
    password: 'StrongPassword123!',
  };

  const repeatedRegistrationEmail = `registration-repeat-${testRunId}@example.com`;

  const passwordResetUser = {
    email: `password-reset-${testRunId}@example.com`,
    oldPassword: 'OldStrongPassword123!',
    newPassword: 'NewStrongPassword123!',
  };

  const registrationResendUser = {
    email: `registration-resend-${testRunId}@example.com`,
    password: 'StrongPassword123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue(mailServiceMock)
      .overrideGuard(ThrottlerGuard)
      .useValue(throttlerGuardMock)
      .compile();

    app = moduleFixture.createNestApplication();

    setupApp(app);

    await app.init();

    prismaService = app.get(PrismaService);
    passwordHasherService = app.get(PasswordHasherService);
    sessionService = app.get(SessionService);
    authService = app.get(AuthService);
    redisService = app.get(RedisService);

    await deleteTestUser();
    await deleteUserByEmail(registrationUser.email);
    await deleteUserByEmail(repeatedRegistrationEmail);
    await deleteUserByEmail(registrationResendUser.email);

    const passwordHash = await passwordHasherService.hash(testUser.password);

    await prismaService.user.create({
      data: {
        email: testUser.email,
        passwordHash,
        twoFactorEnabled: false,
      },
    });

    await deleteUserByEmail(passwordResetUser.email);

    const passwordResetHash = await passwordHasherService.hash(
      passwordResetUser.oldPassword,
    );

    await prismaService.user.create({
      data: {
        email: passwordResetUser.email,
        passwordHash: passwordResetHash,
        twoFactorEnabled: false,
      },
    });
  });

  afterAll(async () => {
    await deleteTestUser();
    await deleteUserByEmail(registrationUser.email);
    await deleteUserByEmail(repeatedRegistrationEmail);
    await deleteUserByEmail(passwordResetUser.email);
    await deleteUserByEmail(registrationResendUser.email);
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

  describe('registration', () => {
    it('should register user using email OTP', async () => {
      await deleteUserByEmail(registrationUser.email);

      mailServiceMock.sendMail.mockClear();

      const startResponse = await request(app.getHttpServer())
        .post('/auth/register/start')
        .send({
          email: `  ${registrationUser.email.toUpperCase()}  `,
          password: registrationUser.password,
        });

      expect(startResponse.status).toBe(204);

      expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: registrationUser.email,
          subject: expect.any(String),
          text: expect.any(String),
          html: expect.any(String),
        }),
      );

      const code = extractOtpFromLastMail();

      const verifyResponse = await request(app.getHttpServer())
        .post('/auth/register/verify')
        .send({
          email: registrationUser.email,
          code,
        });

      expect(verifyResponse.status).toBe(201);

      expect(verifyResponse.body).toEqual({
        id: expect.any(String),
        email: registrationUser.email,
        twoFactorEnabled: false,
        createdAt: expect.any(String),
      });

      const createdUser = await prismaService.user.findUnique({
        where: {
          email: registrationUser.email,
        },
      });

      expect(createdUser).not.toBeNull();

      if (createdUser === null) {
        throw new Error('Registered user was not found in database');
      }

      expect(createdUser.email).toBe(registrationUser.email);

      const passwordIsValid = await passwordHasherService.verify(
        createdUser.passwordHash,
        registrationUser.password,
      );

      expect(passwordIsValid).toBe(true);
    });

    it('should reject registration for existing email', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register/start')
        .send({
          email: registrationUser.email,
          password: registrationUser.password,
        });

      expect(response.status).toBe(409);

      expect(response.body).toEqual(
        expect.objectContaining({
          statusCode: 409,
          message: 'User with this email already exists',
        }),
      );
    });

    it('should reject repeated registration verification after user creation', async () => {
      const startResponse = await request(app.getHttpServer())
        .post('/auth/register/start')
        .send({
          email: repeatedRegistrationEmail,
          password: registrationUser.password,
        });

      expect(startResponse.status).toBe(204);

      const code = extractOtpFromLastMail();

      const firstVerifyResponse = await request(app.getHttpServer())
        .post('/auth/register/verify')
        .send({
          email: repeatedRegistrationEmail,
          code,
        });

      expect(firstVerifyResponse.status).toBe(201);

      const repeatedVerifyResponse = await request(app.getHttpServer())
        .post('/auth/register/verify')
        .send({
          email: repeatedRegistrationEmail,
          code,
        });

      expect(repeatedVerifyResponse.status).toBe(409);
    });
  });

  describe('password reset', () => {
    it('should reset password and revoke existing refresh sessions', async () => {
      const oldLoginResult = await authService.login(
        passwordResetUser.email,
        passwordResetUser.oldPassword,
      );

      expect(oldLoginResult.requiresTwoFactor).toBe(false);

      if (oldLoginResult.requiresTwoFactor) {
        throw new Error(
          'Password reset test user unexpectedly requires two-factor authentication',
        );
      }

      const oldRefreshToken = oldLoginResult.refreshToken;

      mailServiceMock.sendMail.mockClear();

      const startResponse = await request(app.getHttpServer())
        .post('/auth/password-reset/start')
        .send({
          email: passwordResetUser.email,
        });

      expect(startResponse.status).toBe(204);

      expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: passwordResetUser.email,
          subject: expect.any(String),
          text: expect.any(String),
          html: expect.any(String),
        }),
      );

      const code = extractOtpFromLastMail();

      const verifyResponse = await request(app.getHttpServer())
        .post('/auth/password-reset/verify')
        .send({
          email: passwordResetUser.email,
          code,
        });

      expect(verifyResponse.status).toBe(200);

      expect(verifyResponse.body).toEqual({
        challengeId: expect.any(String),
      });

      const verifyBody = verifyResponse.body as {
        challengeId: string;
      };

      const completeResponse = await request(app.getHttpServer())
        .post('/auth/password-reset/complete')
        .send({
          challengeId: verifyBody.challengeId,
          password: passwordResetUser.newPassword,
        });

      expect(completeResponse.status).toBe(204);

      await expect(authService.refresh(oldRefreshToken)).rejects.toThrow(
        'Invalid refresh token',
      );

      await expect(
        authService.login(
          passwordResetUser.email,
          passwordResetUser.oldPassword,
        ),
      ).rejects.toThrow('Invalid email or password');

      const newLoginResult = await authService.login(
        passwordResetUser.email,
        passwordResetUser.newPassword,
      );

      expect(newLoginResult.requiresTwoFactor).toBe(false);

      if (newLoginResult.requiresTwoFactor) {
        throw new Error(
          'Password reset test user unexpectedly requires two-factor authentication',
        );
      }

      expect(newLoginResult.accessToken).toEqual(expect.any(String));

      expect(newLoginResult.refreshToken).toEqual(expect.any(String));

      const repeatedCompleteResponse = await request(app.getHttpServer())
        .post('/auth/password-reset/complete')
        .send({
          challengeId: verifyBody.challengeId,
          password: 'AnotherStrongPassword123!',
        });

      expect(repeatedCompleteResponse.status).toBe(401);
    });
  });

  describe('registration OTP resend', () => {
    it('should replace old registration OTP with a new code', async () => {
      await deleteUserByEmail(registrationResendUser.email);

      await deleteOtpCooldown('registration', registrationResendUser.email);

      mailServiceMock.sendMail.mockClear();

      await authService.startRegistration({
        email: registrationResendUser.email,
        password: registrationResendUser.password,
      });

      expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

      const oldCode = extractOtpFromLastMail();

      await deleteOtpCooldown('registration', registrationResendUser.email);

      mailServiceMock.sendMail.mockClear();

      const resendResponse = await request(app.getHttpServer())
        .post('/auth/register/resend')
        .send({
          email: registrationResendUser.email,
        });

      expect(resendResponse.status).toBe(204);

      expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

      const newCode = extractOtpFromLastMail();

      const oldCodeResponse = await request(app.getHttpServer())
        .post('/auth/register/verify')
        .send({
          email: registrationResendUser.email,
          code: oldCode,
        });

      expect(oldCodeResponse.status).toBe(401);

      const newCodeResponse = await request(app.getHttpServer())
        .post('/auth/register/verify')
        .send({
          email: registrationResendUser.email,
          code: newCode,
        });

      expect(newCodeResponse.status).toBe(201);

      expect(newCodeResponse.body).toEqual({
        id: expect.any(String),
        email: registrationResendUser.email,
        twoFactorEnabled: false,
        createdAt: expect.any(String),
      });
    });
  });

  describe('two-factor login OTP resend', () => {
    it('should replace old login OTP with a new code', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: true,
        },
      });

      await deleteOtpCooldown('two-factor-auth', user.id);

      mailServiceMock.sendMail.mockClear();

      try {
        const loginResult = await authService.login(
          testUser.email,
          testUser.password,
        );

        expect(loginResult.requiresTwoFactor).toBe(true);

        if (!loginResult.requiresTwoFactor) {
          throw new Error(
            'Test user did not require two-factor authentication',
          );
        }

        const oldCode = extractOtpFromLastMail();

        await deleteOtpCooldown('two-factor-auth', user.id);

        mailServiceMock.sendMail.mockClear();

        const resendResponse = await request(app.getHttpServer())
          .post('/auth/login/2fa/resend')
          .send({
            challengeId: loginResult.challengeId,
          });

        expect(resendResponse.status).toBe(204);

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const newCode = extractOtpFromLastMail();

        expect(newCode).not.toBe(oldCode);

        const oldCodeResponse = await request(app.getHttpServer())
          .post('/auth/login/2fa/verify')
          .send({
            challengeId: loginResult.challengeId,
            code: oldCode,
          });

        expect(oldCodeResponse.status).toBe(401);

        const newCodeResponse = await request(app.getHttpServer())
          .post('/auth/login/2fa/verify')
          .send({
            challengeId: loginResult.challengeId,
            code: newCode,
          });

        expect(newCodeResponse.status).toBe(200);

        expect(newCodeResponse.body).toEqual({
          accessToken: expect.any(String),
        });

        const cookies = getResponseCookies(newCodeResponse.headers);

        expect(
          cookies.some((cookie) => cookie.startsWith('refreshToken=')),
        ).toBe(true);

        expect(cookies.some((cookie) => cookie.startsWith('csrfToken='))).toBe(
          true,
        );
      } finally {
        await prismaService.user.update({
          where: {
            email: testUser.email,
          },
          data: {
            twoFactorEnabled: false,
          },
        });

        await deleteOtpCooldown('two-factor-auth', user.id);
      }
    });
  });

  describe('two-factor settings OTP resend', () => {
    it('should replace old settings OTP with a new code', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      const loginBody = authenticatedLoginResponse.body as LoginResponse;

      await deleteOtpCooldown('two-factor-settings-enable', user.id);

      mailServiceMock.sendMail.mockClear();

      try {
        const startResponse = await request(app.getHttpServer())
          .post('/auth/2fa/enable/start')
          .set('Authorization', `Bearer ${loginBody.accessToken}`);

        expect(startResponse.status).toBe(200);

        expect(startResponse.body).toEqual({
          challengeId: expect.any(String),
        });

        const startBody = startResponse.body as {
          challengeId: string;
        };

        const oldCode = extractOtpFromLastMail();

        await deleteOtpCooldown('two-factor-settings-enable', user.id);

        mailServiceMock.sendMail.mockClear();

        const resendResponse = await request(app.getHttpServer())
          .post('/auth/2fa/settings/resend')
          .set('Authorization', `Bearer ${loginBody.accessToken}`)
          .send({
            challengeId: startBody.challengeId,
          });

        expect(resendResponse.status).toBe(204);

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const newCode = extractOtpFromLastMail();

        expect(newCode).not.toBe(oldCode);

        const oldCodeResponse = await request(app.getHttpServer())
          .post('/auth/2fa/enable/confirm')
          .set('Authorization', `Bearer ${loginBody.accessToken}`)
          .send({
            challengeId: startBody.challengeId,
            code: oldCode,
          });

        expect(oldCodeResponse.status).toBe(401);

        const newCodeResponse = await request(app.getHttpServer())
          .post('/auth/2fa/enable/confirm')
          .set('Authorization', `Bearer ${loginBody.accessToken}`)
          .send({
            challengeId: startBody.challengeId,
            code: newCode,
          });

        expect(newCodeResponse.status).toBe(204);

        const enabledUser = await prismaService.user.findUniqueOrThrow({
          where: {
            email: testUser.email,
          },
        });

        expect(enabledUser.twoFactorEnabled).toBe(true);
      } finally {
        await prismaService.user.update({
          where: {
            email: testUser.email,
          },
          data: {
            twoFactorEnabled: false,
          },
        });

        await deleteOtpCooldown('two-factor-settings-enable', user.id);
      }
    });
  });

  async function login(): Promise<SupertestResponse> {
    return request(app.getHttpServer()).post('/auth/login').send({
      email: testUser.email,
      password: testUser.password,
    });
  }

  async function deleteTestUser(): Promise<void> {
    await deleteUserByEmail(testUser.email);
  }

  async function deleteUserByEmail(email: string): Promise<void> {
    const user = await prismaService.user.findUnique({
      where: {
        email,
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

  async function deleteOtpCooldown(
    purpose: string,
    identifier: string,
  ): Promise<void> {
    const normalizedIdentifier = identifier.trim().toLowerCase();

    await redisService.delete(
      `otp:${purpose}:${normalizedIdentifier}:cooldown`,
    );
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
