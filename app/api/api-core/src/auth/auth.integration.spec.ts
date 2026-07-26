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
import { PendingRegistrationService } from './registration/pending-registration.service';
import { TwoFactorChallengeService } from './two-factor/two-factor-challenge.service';
import { PasswordResetChallengeService } from './password-reset/password-reset-challenge.service';
import { TwoFactorSettingsChallengeService } from './two-factor/two-factor-settings-challenge.service';
import { TokenService } from './token/token.service';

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
  let pendingRegistrationService: PendingRegistrationService;
  let twoFactorChallengeService: TwoFactorChallengeService;
  let passwordResetChallengeService: PasswordResetChallengeService;
  let twoFactorSettingsChallengeService: TwoFactorSettingsChallengeService;
  let tokenService: TokenService;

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
    pendingRegistrationService = app.get(PendingRegistrationService);
    twoFactorChallengeService = app.get(TwoFactorChallengeService);
    passwordResetChallengeService = app.get(PasswordResetChallengeService);
    twoFactorSettingsChallengeService = app.get(
      TwoFactorSettingsChallengeService,
    );
    tokenService = app.get(TokenService);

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
        accessToken: expect.any(String),
      });

      expect(verifyResponse.headers['set-cookie']).toEqual(
        expect.arrayContaining([
          expect.stringContaining('refreshToken='),
          expect.stringContaining('csrfToken='),
        ]),
      );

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
        accessToken: expect.any(String),
      });

      expect(newCodeResponse.headers['set-cookie']).toEqual(
        expect.arrayContaining([
          expect.stringContaining('refreshToken='),
          expect.stringContaining('csrfToken='),
        ]),
      );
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

  describe('OTP cooldown', () => {
    it('should reject repeated registration OTP request during cooldown', async () => {
      const cooldownUser = {
        email: `cooldown-${testRunId}@example.com`,
        password: 'StrongPassword123!',
      };

      await deleteUserByEmail(cooldownUser.email);

      await deleteOtpCooldown('registration', cooldownUser.email);

      mailServiceMock.sendMail.mockClear();

      try {
        await authService.startRegistration({
          email: cooldownUser.email,
          password: cooldownUser.password,
        });

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const repeatedResponse = await request(app.getHttpServer())
          .post('/auth/register/resend')
          .send({
            email: cooldownUser.email,
          });

        expect(repeatedResponse.status).toBe(429);

        expect(repeatedResponse.body).toEqual(
          expect.objectContaining({
            statusCode: 429,
            message: 'Verification code was sent recently. Try again later.',
          }),
        );

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        await deleteOtpCooldown('registration', cooldownUser.email);

        const allowedResponse = await request(app.getHttpServer())
          .post('/auth/register/resend')
          .send({
            email: cooldownUser.email,
          });

        expect(allowedResponse.status).toBe(204);

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(2);
      } finally {
        await deleteOtpCooldown('registration', cooldownUser.email);

        await deleteUserByEmail(cooldownUser.email);
      }
    });
  });

  describe('OTP attempts limit', () => {
    it('should invalidate registration OTP after five invalid attempts', async () => {
      const attemptsUser = {
        email: `otp-attempts-${testRunId}@example.com`,
        password: 'StrongPassword123!',
      };

      await deleteUserByEmail(attemptsUser.email);

      await deleteOtpCooldown('registration', attemptsUser.email);

      mailServiceMock.sendMail.mockClear();

      try {
        await authService.startRegistration({
          email: attemptsUser.email,
          password: attemptsUser.password,
        });

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        const invalidCodes = [
          '000001',
          '000002',
          '000003',
          '000004',
          '000005',
        ].map((code) => (code === validCode ? '999999' : code));

        for (const invalidCode of invalidCodes) {
          const response = await request(app.getHttpServer())
            .post('/auth/register/verify')
            .send({
              email: attemptsUser.email,
              code: invalidCode,
            });

          expect(response.status).toBe(401);

          expect(response.body).toEqual(
            expect.objectContaining({
              statusCode: 401,
              message: 'Invalid or expired verification code',
            }),
          );
        }

        await expect(
          authService.verifyRegistration({
            email: attemptsUser.email,
            code: validCode,
          }),
        ).rejects.toThrow('Invalid or expired verification code');

        const createdUser = await prismaService.user.findUnique({
          where: {
            email: attemptsUser.email,
          },
        });

        expect(createdUser).toBeNull();
      } finally {
        await deleteOtpCooldown('registration', attemptsUser.email);

        await deleteUserByEmail(attemptsUser.email);
      }
    });
  });

  describe('expired registration session', () => {
    it('should reject valid OTP when pending registration has expired', async () => {
      const expiredRegistrationUser = {
        email: `expired-registration-${testRunId}@example.com`,
        password: 'StrongPassword123!',
      };

      await deleteUserByEmail(expiredRegistrationUser.email);

      await deleteOtpCooldown('registration', expiredRegistrationUser.email);

      mailServiceMock.sendMail.mockClear();

      try {
        await authService.startRegistration({
          email: expiredRegistrationUser.email,
          password: expiredRegistrationUser.password,
        });

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        await pendingRegistrationService.delete(expiredRegistrationUser.email);

        await expect(
          authService.verifyRegistration({
            email: expiredRegistrationUser.email,
            code: validCode,
          }),
        ).rejects.toThrow('Registration session has expired');

        const createdUser = await prismaService.user.findUnique({
          where: {
            email: expiredRegistrationUser.email,
          },
        });

        expect(createdUser).toBeNull();
      } finally {
        await pendingRegistrationService.delete(expiredRegistrationUser.email);

        await deleteOtpCooldown('registration', expiredRegistrationUser.email);

        await deleteUserByEmail(expiredRegistrationUser.email);
      }
    });
  });

  describe('expired two-factor login challenge', () => {
    it('should reject valid OTP when challenge has expired', async () => {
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

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        await twoFactorChallengeService.delete(loginResult.challengeId);

        await expect(
          authService.verifyTwoFactorLogin(loginResult.challengeId, validCode),
        ).rejects.toThrow(
          'Two-factor authentication challenge is invalid or expired',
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

  describe('expired password reset challenge', () => {
    it('should reject password change when challenge has expired', async () => {
      await deleteOtpCooldown('password-reset', passwordResetUser.email);

      mailServiceMock.sendMail.mockClear();

      try {
        await authService.startPasswordReset(passwordResetUser.email);

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        const verifyResult = await authService.verifyPasswordReset(
          passwordResetUser.email,
          validCode,
        );

        expect(verifyResult.challengeId).toEqual(expect.any(String));

        await passwordResetChallengeService.delete(verifyResult.challengeId);

        await expect(
          authService.completePasswordReset(
            verifyResult.challengeId,
            'ExpiredChallengePassword123!',
          ),
        ).rejects.toThrow('Password reset challenge is invalid or expired');
      } finally {
        await deleteOtpCooldown('password-reset', passwordResetUser.email);
      }
    });
  });

  describe('expired two-factor settings challenge', () => {
    it('should reject valid OTP when settings challenge has expired', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      await deleteOtpCooldown('two-factor-settings-enable', user.id);

      mailServiceMock.sendMail.mockClear();

      try {
        const startResult = await authService.startTwoFactorSettingsChange(
          user.id,
          user.email,
          'enable',
        );

        expect(startResult.challengeId).toEqual(expect.any(String));

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        await twoFactorSettingsChallengeService.delete(startResult.challengeId);

        await expect(
          authService.confirmTwoFactorSettingsChange(
            user.id,
            startResult.challengeId,
            validCode,
          ),
        ).rejects.toThrow(
          'Two-factor settings challenge is invalid or expired',
        );

        const unchangedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            email: testUser.email,
          },
        });

        expect(unchangedUser.twoFactorEnabled).toBe(false);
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

  describe('two-factor settings challenge ownership', () => {
    it('should reject challenge created for another user', async () => {
      const secondUserEmail = `second-user-${testRunId}@example.com`;

      await deleteUserByEmail(secondUserEmail);

      const passwordHash =
        await passwordHasherService.hash('StrongPassword123!');

      const secondUser = await prismaService.user.create({
        data: {
          email: secondUserEmail,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      const primaryUser = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      await deleteOtpCooldown('two-factor-settings-enable', primaryUser.id);

      mailServiceMock.sendMail.mockClear();

      try {
        const startResult = await authService.startTwoFactorSettingsChange(
          primaryUser.id,
          primaryUser.email,
          'enable',
        );

        expect(startResult.challengeId).toEqual(expect.any(String));

        const validCode = extractOtpFromLastMail();

        await expect(
          authService.confirmTwoFactorSettingsChange(
            secondUser.id,
            startResult.challengeId,
            validCode,
          ),
        ).rejects.toThrow(
          'Two-factor settings challenge is invalid or expired',
        );

        const unchangedPrimaryUser = await prismaService.user.findUniqueOrThrow(
          {
            where: {
              id: primaryUser.id,
            },
          },
        );

        const unchangedSecondUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: secondUser.id,
          },
        });

        expect(unchangedPrimaryUser.twoFactorEnabled).toBe(false);

        expect(unchangedSecondUser.twoFactorEnabled).toBe(false);
      } finally {
        await prismaService.user.update({
          where: {
            id: primaryUser.id,
          },
          data: {
            twoFactorEnabled: false,
          },
        });

        await deleteOtpCooldown('two-factor-settings-enable', primaryUser.id);

        await deleteUserByEmail(secondUserEmail);
      }
    });
  });

  describe('two-factor settings resend ownership', () => {
    it('should reject OTP resend for another user challenge', async () => {
      const secondUserEmail = `resend-second-user-${testRunId}@example.com`;

      let challengeId: string | undefined;

      await deleteUserByEmail(secondUserEmail);

      const passwordHash =
        await passwordHasherService.hash('StrongPassword123!');

      const secondUser = await prismaService.user.create({
        data: {
          email: secondUserEmail,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      const primaryUser = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      await deleteOtpCooldown('two-factor-settings-enable', primaryUser.id);

      mailServiceMock.sendMail.mockClear();

      try {
        const startResult = await authService.startTwoFactorSettingsChange(
          primaryUser.id,
          primaryUser.email,
          'enable',
        );

        challengeId = startResult.challengeId;

        expect(challengeId).toEqual(expect.any(String));

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        await expect(
          authService.resendTwoFactorSettingsOtp(secondUser.id, challengeId),
        ).rejects.toThrow(
          'Two-factor settings challenge is invalid or expired',
        );

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const unchangedPrimaryUser = await prismaService.user.findUniqueOrThrow(
          {
            where: {
              id: primaryUser.id,
            },
          },
        );

        const unchangedSecondUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: secondUser.id,
          },
        });

        expect(unchangedPrimaryUser.twoFactorEnabled).toBe(false);

        expect(unchangedSecondUser.twoFactorEnabled).toBe(false);
      } finally {
        if (challengeId !== undefined) {
          await twoFactorSettingsChallengeService.delete(challengeId);
        }

        await deleteOtpCooldown('two-factor-settings-enable', primaryUser.id);

        await prismaService.user.update({
          where: {
            id: primaryUser.id,
          },
          data: {
            twoFactorEnabled: false,
          },
        });

        await deleteUserByEmail(secondUserEmail);
      }
    });
  });

  describe('two-factor login OTP attempts limit', () => {
    it('should invalidate login OTP after five invalid attempts', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: true,
        },
      });

      let challengeId: string | undefined;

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

        challengeId = loginResult.challengeId;

        const validCode = extractOtpFromLastMail();

        const invalidCodes = [
          '000001',
          '000002',
          '000003',
          '000004',
          '000005',
        ].map((code) => (code === validCode ? '999999' : code));

        for (const invalidCode of invalidCodes) {
          await expect(
            authService.verifyTwoFactorLogin(challengeId, invalidCode),
          ).rejects.toThrow('Invalid two-factor authentication code');
        }

        await expect(
          authService.verifyTwoFactorLogin(challengeId, validCode),
        ).rejects.toThrow('Invalid two-factor authentication code');

        const challenge = await twoFactorChallengeService.get(challengeId);

        expect(challenge).not.toBeNull();
      } finally {
        if (challengeId !== undefined) {
          await twoFactorChallengeService.delete(challengeId);
        }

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

  describe('password reset OTP attempts limit', () => {
    it('should invalidate password reset OTP after five invalid attempts', async () => {
      await deleteOtpCooldown('password-reset', passwordResetUser.email);

      mailServiceMock.sendMail.mockClear();

      try {
        await authService.startPasswordReset(passwordResetUser.email);

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        const invalidCodes = [
          '000001',
          '000002',
          '000003',
          '000004',
          '000005',
        ].map((code) => (code === validCode ? '999999' : code));

        for (const invalidCode of invalidCodes) {
          await expect(
            authService.verifyPasswordReset(
              passwordResetUser.email,
              invalidCode,
            ),
          ).rejects.toThrow('Invalid or expired password reset code');
        }

        await expect(
          authService.verifyPasswordReset(passwordResetUser.email, validCode),
        ).rejects.toThrow('Invalid or expired password reset code');
      } finally {
        await deleteOtpCooldown('password-reset', passwordResetUser.email);
      }
    });
  });

  describe('two-factor settings OTP attempts limit', () => {
    it('should invalidate settings OTP after five invalid attempts', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      let challengeId: string | undefined;

      await deleteOtpCooldown('two-factor-settings-enable', user.id);

      mailServiceMock.sendMail.mockClear();

      try {
        const startResult = await authService.startTwoFactorSettingsChange(
          user.id,
          user.email,
          'enable',
        );

        challengeId = startResult.challengeId;

        expect(challengeId).toEqual(expect.any(String));

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const validCode = extractOtpFromLastMail();

        const invalidCodes = [
          '000001',
          '000002',
          '000003',
          '000004',
          '000005',
        ].map((code) => (code === validCode ? '999999' : code));

        for (const invalidCode of invalidCodes) {
          await expect(
            authService.confirmTwoFactorSettingsChange(
              user.id,
              challengeId,
              invalidCode,
            ),
          ).rejects.toThrow('Invalid or expired verification code');
        }

        await expect(
          authService.confirmTwoFactorSettingsChange(
            user.id,
            challengeId,
            validCode,
          ),
        ).rejects.toThrow('Invalid or expired verification code');

        const unchangedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: user.id,
          },
        });

        expect(unchangedUser.twoFactorEnabled).toBe(false);

        const challenge =
          await twoFactorSettingsChallengeService.get(challengeId);

        expect(challenge).not.toBeNull();
      } finally {
        if (challengeId !== undefined) {
          await twoFactorSettingsChallengeService.delete(challengeId);
        }

        await prismaService.user.update({
          where: {
            id: user.id,
          },
          data: {
            twoFactorEnabled: false,
          },
        });

        await deleteOtpCooldown('two-factor-settings-enable', user.id);
      }
    });
  });

  describe('password reset account enumeration protection', () => {
    it('should return success without sending email for unknown account', async () => {
      const unknownEmail = `unknown-password-reset-${testRunId}@example.com`;

      await deleteUserByEmail(unknownEmail);

      mailServiceMock.sendMail.mockClear();

      const response = await request(app.getHttpServer())
        .post('/auth/password-reset/start')
        .send({
          email: unknownEmail,
        });

      expect(response.status).toBe(204);

      expect(response.body).toEqual({});

      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();

      const user = await prismaService.user.findUnique({
        where: {
          email: unknownEmail,
        },
      });

      expect(user).toBeNull();
    });
  });

  describe('registration OTP resend without pending session', () => {
    it('should reject resend when registration session does not exist', async () => {
      const email = `missing-registration-${testRunId}@example.com`;

      await deleteUserByEmail(email);
      await pendingRegistrationService.delete(email);
      await deleteOtpCooldown('registration', email);

      mailServiceMock.sendMail.mockClear();

      await expect(
        authService.resendRegistrationOtp({
          email,
        }),
      ).rejects.toThrow('Registration session has expired');

      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('two-factor login OTP resend without challenge', () => {
    it('should reject resend when login challenge does not exist', async () => {
      const missingChallengeId = randomUUID();

      mailServiceMock.sendMail.mockClear();

      await expect(
        authService.resendTwoFactorLoginOtp(missingChallengeId),
      ).rejects.toThrow(
        'Two-factor authentication challenge is invalid or expired',
      );

      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('two-factor settings OTP resend without challenge', () => {
    it('should reject resend when settings challenge does not exist', async () => {
      const missingChallengeId = randomUUID();

      const user = await prismaService.user.findUniqueOrThrow({
        where: {
          email: testUser.email,
        },
      });

      mailServiceMock.sendMail.mockClear();

      await expect(
        authService.resendTwoFactorSettingsOtp(user.id, missingChallengeId),
      ).rejects.toThrow('Two-factor settings challenge is invalid or expired');

      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('two-factor settings state conflicts', () => {
    it('should reject enabling already enabled two-factor authentication', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: true,
        },
      });

      mailServiceMock.sendMail.mockClear();

      try {
        await expect(
          authService.startTwoFactorSettingsChange(
            user.id,
            user.email,
            'enable',
          ),
        ).rejects.toThrow('Two-factor authentication is already enabled');

        expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
      } finally {
        await prismaService.user.update({
          where: {
            id: user.id,
          },
          data: {
            twoFactorEnabled: false,
          },
        });
      }
    });

    it('should reject disabling already disabled two-factor authentication', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      mailServiceMock.sendMail.mockClear();

      await expect(
        authService.startTwoFactorSettingsChange(
          user.id,
          user.email,
          'disable',
        ),
      ).rejects.toThrow('Two-factor authentication is already disabled');

      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('two-factor settings user identity validation', () => {
    it('should reject settings change when user id and email do not match', async () => {
      const secondUserEmail = `identity-second-user-${testRunId}@example.com`;

      await deleteUserByEmail(secondUserEmail);

      const passwordHash =
        await passwordHasherService.hash('StrongPassword123!');

      const secondUser = await prismaService.user.create({
        data: {
          email: secondUserEmail,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      const primaryUser = await prismaService.user.findUniqueOrThrow({
        where: {
          email: testUser.email,
        },
      });

      mailServiceMock.sendMail.mockClear();

      try {
        await expect(
          authService.startTwoFactorSettingsChange(
            primaryUser.id,
            secondUser.email,
            'enable',
          ),
        ).rejects.toThrow('User is not available');

        expect(mailServiceMock.sendMail).not.toHaveBeenCalled();

        const unchangedPrimaryUser = await prismaService.user.findUniqueOrThrow(
          {
            where: {
              id: primaryUser.id,
            },
          },
        );

        const unchangedSecondUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: secondUser.id,
          },
        });

        expect(unchangedPrimaryUser.twoFactorEnabled).toBe(false);

        expect(unchangedSecondUser.twoFactorEnabled).toBe(false);
      } finally {
        await deleteUserByEmail(secondUserEmail);
      }
    });
  });

  describe('two-factor disable session revocation', () => {
    it('should revoke all refresh sessions after disabling two-factor authentication', async () => {
      const user = await prismaService.user.update({
        where: {
          email: testUser.email,
        },
        data: {
          twoFactorEnabled: false,
        },
      });

      const firstLoginResult = await authService.login(
        testUser.email,
        testUser.password,
      );

      const secondLoginResult = await authService.login(
        testUser.email,
        testUser.password,
      );

      if (
        firstLoginResult.requiresTwoFactor ||
        secondLoginResult.requiresTwoFactor
      ) {
        throw new Error(
          'Test user unexpectedly requires two-factor authentication',
        );
      }

      const firstRefreshToken = firstLoginResult.refreshToken;

      const secondRefreshToken = secondLoginResult.refreshToken;

      await prismaService.user.update({
        where: {
          id: user.id,
        },
        data: {
          twoFactorEnabled: true,
        },
      });

      await deleteOtpCooldown('two-factor-settings-disable', user.id);

      mailServiceMock.sendMail.mockClear();

      let challengeId: string | undefined;

      try {
        const startResult = await authService.startTwoFactorSettingsChange(
          user.id,
          user.email,
          'disable',
        );

        challengeId = startResult.challengeId;

        expect(challengeId).toEqual(expect.any(String));

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        const code = extractOtpFromLastMail();

        await authService.confirmTwoFactorSettingsChange(
          user.id,
          challengeId,
          code,
        );

        const updatedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: user.id,
          },
        });

        expect(updatedUser.twoFactorEnabled).toBe(false);

        await expect(authService.refresh(firstRefreshToken)).rejects.toThrow(
          'Invalid refresh token',
        );

        await expect(authService.refresh(secondRefreshToken)).rejects.toThrow(
          'Invalid refresh token',
        );
      } finally {
        if (challengeId !== undefined) {
          await twoFactorSettingsChallengeService.delete(challengeId);
        }

        await sessionService.deleteAllByUserId(user.id);

        await prismaService.user.update({
          where: {
            id: user.id,
          },
          data: {
            twoFactorEnabled: false,
          },
        });

        await deleteOtpCooldown('two-factor-settings-disable', user.id);
      }
    });
  });

  describe('GET /auth/me database validation', () => {
    it('should return current database email instead of JWT email', async () => {
      const originalEmail = `me-original-${testRunId}@example.com`;

      const updatedEmail = `me-updated-${testRunId}@example.com`;

      const passwordHash =
        await passwordHasherService.hash('StrongPassword123!');

      const user = await prismaService.user.create({
        data: {
          email: originalEmail,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      try {
        const accessToken = await tokenService.createAccessToken(
          user.id,
          originalEmail,
        );

        await prismaService.user.update({
          where: {
            id: user.id,
          },
          data: {
            email: updatedEmail,
          },
        });

        const response = await request(app.getHttpServer())
          .get('/auth/me')
          .set('Authorization', `Bearer ${accessToken}`);

        expect(response.status).toBe(200);

        const responseBody = response.body as {
          id: string;
          email: string;
        };

        expect(responseBody).toEqual({
          id: user.id,
          email: updatedEmail,
        });

        expect(responseBody.email).not.toBe(originalEmail);
      } finally {
        await deleteUserByEmail(originalEmail);
        await deleteUserByEmail(updatedEmail);
      }
    });

    it('should reject valid JWT when user no longer exists', async () => {
      const email = `me-deleted-${testRunId}@example.com`;

      const passwordHash =
        await passwordHasherService.hash('StrongPassword123!');

      const user = await prismaService.user.create({
        data: {
          email,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      const accessToken = await tokenService.createAccessToken(user.id, email);

      await prismaService.user.delete({
        where: {
          id: user.id,
        },
      });

      const response = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(401);
    });
  });

  describe('email change', () => {
    it('should change email without 2FA and revoke existing sessions', async () => {
      const originalEmail = `email-change-${testRunId}@example.com`;
      const newEmail = `email-change-new-${testRunId}@example.com`;
      const password = 'StrongPassword123!';

      await deleteUserByEmail(originalEmail);
      await deleteUserByEmail(newEmail);
      await deleteOtpCooldown('email-change', newEmail);

      const passwordHash = await passwordHasherService.hash(password);

      const user = await prismaService.user.create({
        data: {
          email: originalEmail,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      let challengeId: string | undefined;

      try {
        const loginResult = await authService.login(originalEmail, password);

        expect(loginResult.requiresTwoFactor).toBe(false);

        if (loginResult.requiresTwoFactor) {
          throw new Error(
            'Email change test user unexpectedly requires two-factor authentication',
          );
        }

        const oldAccessToken = loginResult.accessToken;
        const oldRefreshToken = loginResult.refreshToken;

        mailServiceMock.sendMail.mockClear();

        const startResponse = await request(app.getHttpServer())
          .post('/auth/email-change/start')
          .set('Authorization', `Bearer ${oldAccessToken}`)
          .send({
            newEmail,
            currentPassword: password,
          });

        expect(startResponse.status).toBe(200);

        expect(startResponse.body).toEqual({
          challengeId: expect.any(String),
          step: 'verify-new-email',
        });

        const startBody = startResponse.body as {
          challengeId: string;
          step: 'verify-new-email';
        };

        challengeId = startBody.challengeId;

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
          expect.objectContaining({
            to: newEmail,
            subject: expect.any(String),
            text: expect.any(String),
            html: expect.any(String),
          }),
        );

        const code = extractOtpFromLastMail();

        const confirmResponse = await request(app.getHttpServer())
          .post('/auth/email-change/confirm')
          .set('Authorization', `Bearer ${oldAccessToken}`)
          .send({
            challengeId,
            code,
          });

        expect(confirmResponse.status).toBe(204);

        const updatedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: user.id,
          },
        });

        expect(updatedUser.email).toBe(newEmail);

        const userWithOldEmail = await prismaService.user.findUnique({
          where: {
            email: originalEmail,
          },
        });

        expect(userWithOldEmail).toBeNull();

        const meResponse = await request(app.getHttpServer())
          .get('/auth/me')
          .set('Authorization', `Bearer ${oldAccessToken}`);

        expect(meResponse.status).toBe(200);

        expect(meResponse.body).toEqual({
          id: user.id,
          email: newEmail,
        });

        await expect(authService.refresh(oldRefreshToken)).rejects.toThrow(
          'Invalid refresh token',
        );

        await expect(
          authService.login(originalEmail, password),
        ).rejects.toThrow('Invalid email or password');

        const newLoginResult = await authService.login(newEmail, password);

        expect(newLoginResult.requiresTwoFactor).toBe(false);

        if (newLoginResult.requiresTwoFactor) {
          throw new Error(
            'User unexpectedly requires two-factor authentication',
          );
        }

        expect(newLoginResult.accessToken).toEqual(expect.any(String));

        expect(newLoginResult.refreshToken).toEqual(expect.any(String));
      } finally {
        await sessionService.deleteAllByUserId(user.id);

        await deleteOtpCooldown('email-change', newEmail);

        await deleteUserByEmail(originalEmail);
        await deleteUserByEmail(newEmail);
      }
    });

    it('should verify current and new email when 2FA is enabled', async () => {
      const originalEmail = `email-change-2fa-${testRunId}@example.com`;
      const newEmail = `email-change-2fa-new-${testRunId}@example.com`;
      const password = 'StrongPassword123!';

      await deleteUserByEmail(originalEmail);
      await deleteUserByEmail(newEmail);

      const passwordHash = await passwordHasherService.hash(password);

      const user = await prismaService.user.create({
        data: {
          email: originalEmail,
          passwordHash,
          twoFactorEnabled: true,
        },
      });

      await deleteOtpCooldown('email-change', user.id);
      await deleteOtpCooldown('email-change', newEmail);

      const accessToken = await tokenService.createAccessToken(
        user.id,
        originalEmail,
      );

      try {
        mailServiceMock.sendMail.mockClear();

        const startResponse = await request(app.getHttpServer())
          .post('/auth/email-change/start')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            newEmail,
            currentPassword: password,
          });

        expect(startResponse.status).toBe(200);

        expect(startResponse.body).toEqual({
          challengeId: expect.any(String),
          step: 'verify-current-email',
        });

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(1);

        expect(mailServiceMock.sendMail).toHaveBeenLastCalledWith(
          expect.objectContaining({
            to: originalEmail,
          }),
        );

        const startBody = startResponse.body as {
          challengeId: string;
          step: 'verify-current-email';
        };

        const currentEmailCode = extractOtpFromLastMail();

        await deleteOtpCooldown('email-change', newEmail);

        const verifyCurrentResponse = await request(app.getHttpServer())
          .post('/auth/email-change/verify-current')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            challengeId: startBody.challengeId,
            code: currentEmailCode,
          });

        expect(verifyCurrentResponse.status).toBe(200);

        expect(verifyCurrentResponse.body).toEqual({
          challengeId: startBody.challengeId,
          step: 'verify-new-email',
        });

        expect(mailServiceMock.sendMail).toHaveBeenCalledTimes(2);

        expect(mailServiceMock.sendMail).toHaveBeenLastCalledWith(
          expect.objectContaining({
            to: newEmail,
          }),
        );

        const newEmailCode = extractOtpFromLastMail();

        const confirmResponse = await request(app.getHttpServer())
          .post('/auth/email-change/confirm')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            challengeId: startBody.challengeId,
            code: newEmailCode,
          });

        expect(confirmResponse.status).toBe(204);

        const updatedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: user.id,
          },
        });

        expect(updatedUser.email).toBe(newEmail);
        expect(updatedUser.twoFactorEnabled).toBe(true);

        const meResponse = await request(app.getHttpServer())
          .get('/auth/me')
          .set('Authorization', `Bearer ${accessToken}`);

        expect(meResponse.status).toBe(200);

        expect(meResponse.body).toEqual({
          id: user.id,
          email: newEmail,
        });
      } finally {
        await sessionService.deleteAllByUserId(user.id);

        await deleteOtpCooldown('email-change', user.id);
        await deleteOtpCooldown('email-change', newEmail);

        await deleteUserByEmail(originalEmail);
        await deleteUserByEmail(newEmail);
      }
    });

    it('should reject email change with invalid current password', async () => {
      const email = `email-change-password-${testRunId}@example.com`;
      const newEmail = `email-change-password-new-${testRunId}@example.com`;
      const password = 'StrongPassword123!';

      await deleteUserByEmail(email);
      await deleteUserByEmail(newEmail);

      const passwordHash = await passwordHasherService.hash(password);

      const user = await prismaService.user.create({
        data: {
          email,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      const accessToken = await tokenService.createAccessToken(user.id, email);

      try {
        mailServiceMock.sendMail.mockClear();

        const response = await request(app.getHttpServer())
          .post('/auth/email-change/start')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            newEmail,
            currentPassword: 'WrongPassword123!',
          });

        expect(response.status).toBe(401);

        expect(response.body).toEqual(
          expect.objectContaining({
            statusCode: 401,
            message: 'Invalid current password',
          }),
        );

        expect(mailServiceMock.sendMail).not.toHaveBeenCalled();

        const unchangedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: user.id,
          },
        });

        expect(unchangedUser.email).toBe(email);
      } finally {
        await deleteOtpCooldown('email-change', newEmail);

        await deleteUserByEmail(email);
        await deleteUserByEmail(newEmail);
      }
    });

    it('should reject email change when new email is already occupied', async () => {
      const email = `email-change-owner-${testRunId}@example.com`;
      const occupiedEmail = `email-change-occupied-${testRunId}@example.com`;
      const password = 'StrongPassword123!';

      await deleteUserByEmail(email);
      await deleteUserByEmail(occupiedEmail);

      const passwordHash = await passwordHasherService.hash(password);

      const user = await prismaService.user.create({
        data: {
          email,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      await prismaService.user.create({
        data: {
          email: occupiedEmail,
          passwordHash,
          twoFactorEnabled: false,
        },
      });

      try {
        mailServiceMock.sendMail.mockClear();

        await expect(
          authService.startEmailChange(user.id, occupiedEmail, password),
        ).rejects.toThrow('User with this email already exists');

        expect(mailServiceMock.sendMail).not.toHaveBeenCalled();

        const unchangedUser = await prismaService.user.findUniqueOrThrow({
          where: {
            id: user.id,
          },
        });

        expect(unchangedUser.email).toBe(email);
      } finally {
        await deleteOtpCooldown('email-change', occupiedEmail);

        await deleteUserByEmail(email);
        await deleteUserByEmail(occupiedEmail);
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
