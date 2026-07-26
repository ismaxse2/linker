import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthenticatedUser } from './jwt/jwt.strategy';

describe('AuthController', () => {
  let controller: AuthController;

  const authServiceMock = {
    startRegistration:
      jest.fn<(data: { email: string; password: string }) => Promise<void>>(),

    verifyRegistration: jest.fn<
      (dto: { email: string; code: string }) => Promise<{
        accessToken: string;
        refreshToken: string;
      }>
    >(),

    resendRegistrationOtp:
      jest.fn<(data: { email: string }) => Promise<void>>(),

    login: jest.fn<
      (
        email: string,
        password: string,
      ) => Promise<
        | {
            requiresTwoFactor: false;
            accessToken: string;
            refreshToken: string;
          }
        | {
            requiresTwoFactor: true;
            challengeId: string;
          }
      >
    >(),

    verifyTwoFactorLogin: jest.fn<
      (
        challengeId: string,
        code: string,
      ) => Promise<{
        accessToken: string;
        refreshToken: string;
      }>
    >(),

    logout: jest.fn<(refreshToken: string) => Promise<void>>(),

    refresh: jest.fn<
      (refreshToken: string) => Promise<{
        accessToken: string;
      }>
    >(),

    startPasswordReset: jest.fn<(email: string) => Promise<void>>(),

    verifyPasswordReset: jest.fn<
      (
        email: string,
        code: string,
      ) => Promise<{
        challengeId: string;
      }>
    >(),

    completePasswordReset:
      jest.fn<(challengeId: string, password: string) => Promise<void>>(),

    startTwoFactorSettingsChange:
      jest.fn<
        (
          userId: string,
          email: string,
          action: 'enable' | 'disable',
        ) => Promise<{ challengeId: string }>
      >(),

    confirmTwoFactorSettingsChange:
      jest.fn<
        (userId: string, challengeId: string, code: string) => Promise<void>
      >(),

    resendTwoFactorLoginOtp: jest.fn<(challengeId: string) => Promise<void>>(),

    resendTwoFactorSettingsOtp:
      jest.fn<(userId: string, challengeId: string) => Promise<void>>(),

    startEmailChange: jest.fn<
      (
        userId: string,
        newEmail: string,
        currentPassword: string,
      ) => Promise<{
        challengeId: string;
        step: 'verify-current-email' | 'verify-new-email';
      }>
    >(),

    verifyCurrentEmailChange: jest.fn<
      (
        userId: string,
        challengeId: string,
        code: string,
      ) => Promise<{
        challengeId: string;
        step: 'verify-new-email';
      }>
    >(),

    confirmEmailChange:
      jest.fn<
        (userId: string, challengeId: string, code: string) => Promise<void>
      >(),

    resendEmailChangeOtp: jest.fn<
      (
        userId: string,
        challengeId: string,
      ) => Promise<{
        challengeId: string;
        step: 'verify-current-email' | 'verify-new-email';
      }>
    >(),
  };

  const responseMock = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
  };

  const csrfServiceMock = {
    generateToken: jest.fn<() => string>(),

    validateToken:
      jest.fn<
        (
          cookieToken: string | undefined,
          headerToken: string | undefined,
        ) => boolean
      >(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    authServiceMock.startRegistration.mockResolvedValue(undefined);

    authServiceMock.resendRegistrationOtp.mockResolvedValue(undefined);

    authServiceMock.refresh.mockResolvedValue({
      accessToken: 'new-access-token',
    });

    authServiceMock.login.mockResolvedValue({
      requiresTwoFactor: false,
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    authServiceMock.logout.mockResolvedValue(undefined);

    authServiceMock.verifyTwoFactorLogin.mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    authServiceMock.startPasswordReset.mockResolvedValue(undefined);

    authServiceMock.verifyPasswordReset.mockResolvedValue({
      challengeId: 'password-reset-challenge-id',
    });

    authServiceMock.completePasswordReset.mockResolvedValue(undefined);

    csrfServiceMock.generateToken.mockReturnValue('csrf-token');
    csrfServiceMock.validateToken.mockReturnValue(true);

    authServiceMock.startTwoFactorSettingsChange.mockResolvedValue({
      challengeId: 'two-factor-settings-challenge-id',
    });

    authServiceMock.confirmTwoFactorSettingsChange.mockResolvedValue(undefined);

    authServiceMock.resendTwoFactorLoginOtp.mockResolvedValue(undefined);

    authServiceMock.resendTwoFactorSettingsOtp.mockResolvedValue(undefined);

    authServiceMock.startEmailChange.mockResolvedValue({
      challengeId: 'email-change-challenge-id',
      step: 'verify-new-email',
    });

    authServiceMock.verifyCurrentEmailChange.mockResolvedValue({
      challengeId: 'email-change-challenge-id',
      step: 'verify-new-email',
    });

    authServiceMock.confirmEmailChange.mockResolvedValue(undefined);

    authServiceMock.resendEmailChangeOtp.mockResolvedValue({
      challengeId: 'email-change-challenge-id',
      step: 'verify-new-email',
    });

    controller = new AuthController(
      authServiceMock as unknown as AuthService,
      csrfServiceMock,
    );
  });

  describe('startRegistration', () => {
    it('should pass registration data to AuthService', async () => {
      const dto = {
        email: 'user@example.com',
        password: 'StrongPassword123!',
      };

      const result = await controller.startRegistration(dto);

      expect(authServiceMock.startRegistration).toHaveBeenCalledWith(dto);

      expect(result).toBeUndefined();
    });
  });

  describe('verifyRegistration', () => {
    it('should verify registration, set auth cookies and return access token', async () => {
      const response = {
        cookie: jest.fn(),
      };

      authServiceMock.verifyRegistration.mockResolvedValue({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });

      const result = await controller.verifyRegistration(
        {
          email: 'user@example.com',
          code: '020149',
        },
        response as never,
      );

      expect(authServiceMock.verifyRegistration).toHaveBeenCalledWith({
        email: 'user@example.com',
        code: '020149',
      });

      expect(response.cookie).toHaveBeenCalledWith(
        'refreshToken',
        'refresh-token',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'lax',
          path: '/auth',
        }),
      );

      expect(response.cookie).toHaveBeenCalledWith(
        'csrfToken',
        expect.any(String),
        expect.objectContaining({
          httpOnly: false,
          sameSite: 'lax',
          path: '/',
        }),
      );

      expect(result).toEqual({
        accessToken: 'access-token',
      });
    });
  });

  describe('resendRegistrationOtp', () => {
    it('should pass email to AuthService', async () => {
      const dto = {
        email: 'user@example.com',
      };

      const result = await controller.resendRegistrationOtp(dto);

      expect(authServiceMock.resendRegistrationOtp).toHaveBeenCalledWith(dto);

      expect(result).toBeUndefined();
    });
  });

  describe('login', () => {
    it('should set auth cookies and return access token', async () => {
      authServiceMock.login.mockResolvedValue({
        requiresTwoFactor: false,
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });

      const result = await controller.login(
        {
          email: 'user@example.com',
          password: 'StrongPassword123!',
        },
        responseMock as unknown as Response,
      );

      expect(authServiceMock.login).toHaveBeenCalledWith(
        'user@example.com',
        'StrongPassword123!',
      );

      expect(responseMock.cookie).toHaveBeenCalledWith(
        'refreshToken',
        'refresh-token',
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/auth',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        },
      );

      expect(responseMock.cookie).toHaveBeenCalledWith(
        'csrfToken',
        'csrf-token',
        {
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        },
      );

      expect(responseMock.cookie).toHaveBeenCalledTimes(2);

      expect(result).toEqual({
        requiresTwoFactor: false,
        accessToken: 'access-token',
      });
    });

    it('should not set cookies when two-factor authentication is required', async () => {
      authServiceMock.login.mockResolvedValue({
        requiresTwoFactor: true,
        challengeId: 'challenge-id',
      });

      const result = await controller.login(
        {
          email: 'user@example.com',
          password: 'StrongPassword123!',
        },
        responseMock as unknown as Response,
      );

      expect(authServiceMock.login).toHaveBeenCalledWith(
        'user@example.com',
        'StrongPassword123!',
      );

      expect(responseMock.cookie).not.toHaveBeenCalled();

      expect(result).toEqual({
        requiresTwoFactor: true,
        challengeId: 'challenge-id',
      });
    });
  });

  describe('getCurrentUser', () => {
    it('should return authenticated user from request', () => {
      const authenticatedUser: AuthenticatedUser = {
        id: 'user-id',
        email: 'user@example.com',
      };

      const request = {
        user: authenticatedUser,
      };

      const result = controller.getCurrentUser(
        request as Parameters<AuthController['getCurrentUser']>[0],
      );

      expect(result).toEqual(authenticatedUser);
    });
  });

  describe('refresh', () => {
    it('should refresh access token using valid cookies and CSRF header', async () => {
      const request = {
        cookies: {
          refreshToken: 'refresh-token',
          csrfToken: 'csrf-token',
        },
        headers: {
          'x-csrf-token': 'csrf-token',
        },
      };

      const result = await controller.refresh(
        request as unknown as Parameters<AuthController['refresh']>[0],
      );

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'csrf-token',
        'csrf-token',
      );

      expect(authServiceMock.refresh).toHaveBeenCalledWith('refresh-token');

      expect(result).toEqual({
        accessToken: 'new-access-token',
      });
    });

    it('should throw UnauthorizedException when refresh cookie is missing', async () => {
      const request = {
        cookies: {
          csrfToken: 'csrf-token',
        },
        headers: {
          'x-csrf-token': 'csrf-token',
        },
      };

      await expect(
        controller.refresh(
          request as unknown as Parameters<AuthController['refresh']>[0],
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'csrf-token',
        'csrf-token',
      );

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('should delete session and clear auth cookies', async () => {
      const request = {
        cookies: {
          refreshToken: 'refresh-token',
          csrfToken: 'csrf-token',
        },
        headers: {
          'x-csrf-token': 'csrf-token',
        },
      };

      const result = await controller.logout(
        request as unknown as Parameters<AuthController['logout']>[0],
        responseMock as unknown as Response,
      );

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'csrf-token',
        'csrf-token',
      );

      expect(authServiceMock.logout).toHaveBeenCalledWith('refresh-token');

      expect(responseMock.clearCookie).toHaveBeenCalledWith('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/auth',
      });

      expect(responseMock.clearCookie).toHaveBeenCalledWith('csrfToken', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });

      expect(responseMock.clearCookie).toHaveBeenCalledTimes(2);
      expect(result).toBeUndefined();
    });

    it('should clear cookies when refresh token is missing', async () => {
      const request = {
        cookies: {
          csrfToken: 'csrf-token',
        },
        headers: {
          'x-csrf-token': 'csrf-token',
        },
      };

      await controller.logout(
        request as unknown as Parameters<AuthController['logout']>[0],
        responseMock as unknown as Response,
      );

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'csrf-token',
        'csrf-token',
      );

      expect(authServiceMock.logout).not.toHaveBeenCalled();

      expect(responseMock.clearCookie).toHaveBeenCalledWith('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/auth',
      });

      expect(responseMock.clearCookie).toHaveBeenCalledWith('csrfToken', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });

      expect(responseMock.clearCookie).toHaveBeenCalledTimes(2);
    });
  });

  describe('verifyTwoFactorLogin', () => {
    it('should verify 2FA, set auth cookies and return access token', async () => {
      const result = await controller.verifyTwoFactorLogin(
        {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          code: '123456',
        },
        responseMock as unknown as Response,
      );

      expect(authServiceMock.verifyTwoFactorLogin).toHaveBeenCalledWith(
        '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
        '123456',
      );

      expect(responseMock.cookie).toHaveBeenCalledWith(
        'refreshToken',
        'refresh-token',
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/auth',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        },
      );

      expect(responseMock.cookie).toHaveBeenCalledWith(
        'csrfToken',
        'csrf-token',
        {
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        },
      );

      expect(responseMock.cookie).toHaveBeenCalledTimes(2);

      expect(result).toEqual({
        accessToken: 'access-token',
      });
    });
  });

  describe('startPasswordReset', () => {
    it('should pass email to AuthService', async () => {
      const result = await controller.startPasswordReset({
        email: 'user@example.com',
      });

      expect(authServiceMock.startPasswordReset).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(result).toBeUndefined();
    });
  });

  describe('resendPasswordResetOtp', () => {
    it('should resend password reset OTP', async () => {
      const result = await controller.resendPasswordResetOtp({
        email: 'user@example.com',
      });

      expect(authServiceMock.startPasswordReset).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(result).toBeUndefined();
    });
  });

  describe('verifyPasswordReset', () => {
    it('should verify password reset OTP and return challenge id', async () => {
      const result = await controller.verifyPasswordReset({
        email: 'user@example.com',
        code: '123456',
      });

      expect(authServiceMock.verifyPasswordReset).toHaveBeenCalledWith(
        'user@example.com',
        '123456',
      );

      expect(result).toEqual({
        challengeId: 'password-reset-challenge-id',
      });
    });
  });

  describe('completePasswordReset', () => {
    it('should complete password reset', async () => {
      const result = await controller.completePasswordReset({
        challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
        password: 'NewStrongPassword123!',
      });

      expect(authServiceMock.completePasswordReset).toHaveBeenCalledWith(
        '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
        'NewStrongPassword123!',
      );

      expect(result).toBeUndefined();
    });
  });

  describe('CSRF protection', () => {
    it('should reject refresh request with invalid CSRF token', async () => {
      csrfServiceMock.validateToken.mockReturnValue(false);

      const request = {
        cookies: {
          refreshToken: 'refresh-token',
          csrfToken: 'cookie-token',
        },
        headers: {
          'x-csrf-token': 'wrong-header-token',
        },
      };

      await expect(
        controller.refresh(
          request as unknown as Parameters<AuthController['refresh']>[0],
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'cookie-token',
        'wrong-header-token',
      );

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
    });

    it('should reject refresh request without CSRF header', async () => {
      csrfServiceMock.validateToken.mockReturnValue(false);

      const request = {
        cookies: {
          refreshToken: 'refresh-token',
          csrfToken: 'csrf-token',
        },
        headers: {},
      };

      await expect(
        controller.refresh(
          request as unknown as Parameters<AuthController['refresh']>[0],
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'csrf-token',
        undefined,
      );

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
    });

    it('should reject logout request without CSRF header', async () => {
      csrfServiceMock.validateToken.mockReturnValue(false);

      const request = {
        cookies: {
          refreshToken: 'refresh-token',
          csrfToken: 'csrf-token',
        },
        headers: {},
      };

      await expect(
        controller.logout(
          request as unknown as Parameters<AuthController['logout']>[0],
          responseMock as unknown as Response,
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(csrfServiceMock.validateToken).toHaveBeenCalledWith(
        'csrf-token',
        undefined,
      );

      expect(authServiceMock.logout).not.toHaveBeenCalled();
      expect(responseMock.clearCookie).not.toHaveBeenCalled();
    });
  });

  describe('two-factor settings', () => {
    const authenticatedUser: AuthenticatedUser = {
      id: 'user-id',
      email: 'user@example.com',
    };

    const request = {
      user: authenticatedUser,
    };

    describe('startTwoFactorEnable', () => {
      it('should start enabling two-factor authentication', async () => {
        const result = await controller.startTwoFactorEnable(
          request as Parameters<AuthController['startTwoFactorEnable']>[0],
        );

        expect(
          authServiceMock.startTwoFactorSettingsChange,
        ).toHaveBeenCalledWith('user-id', 'user@example.com', 'enable');

        expect(result).toEqual({
          challengeId: 'two-factor-settings-challenge-id',
        });
      });
    });

    describe('confirmTwoFactorEnable', () => {
      it('should confirm enabling two-factor authentication', async () => {
        const dto = {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          code: '123456',
        };

        const result = await controller.confirmTwoFactorEnable(
          request as Parameters<AuthController['confirmTwoFactorEnable']>[0],
          dto,
        );

        expect(
          authServiceMock.confirmTwoFactorSettingsChange,
        ).toHaveBeenCalledWith(
          'user-id',
          '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          '123456',
        );

        expect(result).toBeUndefined();
      });
    });

    describe('startTwoFactorDisable', () => {
      it('should start disabling two-factor authentication', async () => {
        const result = await controller.startTwoFactorDisable(
          request as Parameters<AuthController['startTwoFactorDisable']>[0],
        );

        expect(
          authServiceMock.startTwoFactorSettingsChange,
        ).toHaveBeenCalledWith('user-id', 'user@example.com', 'disable');

        expect(result).toEqual({
          challengeId: 'two-factor-settings-challenge-id',
        });
      });
    });

    describe('confirmTwoFactorDisable', () => {
      it('should confirm disabling two-factor authentication', async () => {
        const dto = {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          code: '123456',
        };

        const result = await controller.confirmTwoFactorDisable(
          request as Parameters<AuthController['confirmTwoFactorDisable']>[0],
          dto,
        );

        expect(
          authServiceMock.confirmTwoFactorSettingsChange,
        ).toHaveBeenCalledWith(
          'user-id',
          '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          '123456',
        );

        expect(result).toBeUndefined();
      });
    });
  });

  describe('resendTwoFactorLoginOtp', () => {
    it('should resend login 2FA OTP', async () => {
      const result = await controller.resendTwoFactorLoginOtp({
        challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
      });

      expect(authServiceMock.resendTwoFactorLoginOtp).toHaveBeenCalledWith(
        '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
      );

      expect(result).toBeUndefined();
    });
  });

  describe('resendTwoFactorSettingsOtp', () => {
    it('should resend 2FA settings OTP', async () => {
      const request = {
        user: {
          id: 'user-id',
          email: 'user@example.com',
        },
      };

      const result = await controller.resendTwoFactorSettingsOtp(
        request as unknown as Parameters<
          AuthController['resendTwoFactorSettingsOtp']
        >[0],
        {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
        },
      );

      expect(authServiceMock.resendTwoFactorSettingsOtp).toHaveBeenCalledWith(
        'user-id',
        '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
      );

      expect(result).toBeUndefined();
    });
  });

  describe('email change', () => {
    const authenticatedUser: AuthenticatedUser = {
      id: 'user-id',
      email: 'current@example.com',
    };

    const request = {
      user: authenticatedUser,
    };

    describe('startEmailChange', () => {
      it('should start email change', async () => {
        const dto = {
          newEmail: 'new@example.com',
          currentPassword: 'StrongPassword123!',
        };

        const result = await controller.startEmailChange(
          request as Parameters<AuthController['startEmailChange']>[0],
          dto,
        );

        expect(authServiceMock.startEmailChange).toHaveBeenCalledWith(
          'user-id',
          'new@example.com',
          'StrongPassword123!',
        );

        expect(result).toEqual({
          challengeId: 'email-change-challenge-id',
          step: 'verify-new-email',
        });
      });

      it('should return current email verification step when 2FA is enabled', async () => {
        authServiceMock.startEmailChange.mockResolvedValue({
          challengeId: 'email-change-challenge-id',
          step: 'verify-current-email',
        });

        const result = await controller.startEmailChange(
          request as Parameters<AuthController['startEmailChange']>[0],
          {
            newEmail: 'new@example.com',
            currentPassword: 'StrongPassword123!',
          },
        );

        expect(result).toEqual({
          challengeId: 'email-change-challenge-id',
          step: 'verify-current-email',
        });
      });
    });

    describe('verifyCurrentEmailChange', () => {
      it('should verify current email and return next step', async () => {
        const dto = {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          code: '123456',
        };

        const result = await controller.verifyCurrentEmailChange(
          request as Parameters<AuthController['verifyCurrentEmailChange']>[0],
          dto,
        );

        expect(authServiceMock.verifyCurrentEmailChange).toHaveBeenCalledWith(
          'user-id',
          '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          '123456',
        );

        expect(result).toEqual({
          challengeId: 'email-change-challenge-id',
          step: 'verify-new-email',
        });
      });
    });

    describe('confirmEmailChange', () => {
      it('should confirm email change', async () => {
        const dto = {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          code: '654321',
        };

        const result = await controller.confirmEmailChange(
          request as Parameters<AuthController['confirmEmailChange']>[0],
          dto,
        );

        expect(authServiceMock.confirmEmailChange).toHaveBeenCalledWith(
          'user-id',
          '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          '654321',
        );

        expect(result).toBeUndefined();
      });
    });

    describe('resendEmailChangeOtp', () => {
      it('should resend email change OTP', async () => {
        const dto = {
          challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
        };

        const result = await controller.resendEmailChangeOtp(
          request as Parameters<AuthController['resendEmailChangeOtp']>[0],
          dto,
        );

        expect(authServiceMock.resendEmailChangeOtp).toHaveBeenCalledWith(
          'user-id',
          '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
        );

        expect(result).toEqual({
          challengeId: 'email-change-challenge-id',
          step: 'verify-new-email',
        });
      });

      it('should return the current challenge step', async () => {
        authServiceMock.resendEmailChangeOtp.mockResolvedValue({
          challengeId: 'email-change-challenge-id',
          step: 'verify-current-email',
        });

        const result = await controller.resendEmailChangeOtp(
          request as Parameters<AuthController['resendEmailChangeOtp']>[0],
          {
            challengeId: '3f77d07a-90f7-4dce-b7bd-58dba713b8f7',
          },
        );

        expect(result).toEqual({
          challengeId: 'email-change-challenge-id',
          step: 'verify-current-email',
        });
      });
    });
  });
});
