import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Response } from 'express';
import { User } from '../users/entities/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthenticatedUser } from './jwt/jwt.strategy';
import { UnauthorizedException } from '@nestjs/common';

describe('AuthController', () => {
  let controller: AuthController;

  const authServiceMock = {
    startRegistration:
      jest.fn<(data: { email: string; password: string }) => Promise<void>>(),

    verifyRegistration:
      jest.fn<(data: { email: string; code: string }) => Promise<User>>(),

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

    refresh:
      jest.fn<(refreshToken: string) => Promise<{ accessToken: string }>>(),

    startPasswordReset: jest.fn<(email: string) => Promise<void>>(),

    verifyPasswordReset:
      jest.fn<
        (email: string, code: string) => Promise<{ challengeId: string }>
      >(),

    completePasswordReset:
      jest.fn<(challengeId: string, password: string) => Promise<void>>(),
  };

  const responseMock = {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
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

    controller = new AuthController(authServiceMock as unknown as AuthService);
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
    it('should verify registration and return safe user data', async () => {
      const createdUser: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T13:14:41.355Z'),
        updatedAt: new Date('2026-07-19T13:14:41.355Z'),
      };

      authServiceMock.verifyRegistration.mockResolvedValue(createdUser);

      const result = await controller.verifyRegistration({
        email: 'user@example.com',
        code: '020149',
      });

      expect(authServiceMock.verifyRegistration).toHaveBeenCalledWith({
        email: 'user@example.com',
        code: '020149',
      });

      expect(result).toEqual({
        id: 'user-id',
        email: 'user@example.com',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T13:14:41.355Z'),
      });

      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('updatedAt');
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
    it('should set refresh token cookie and return access token', async () => {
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

      expect(result).toEqual({
        requiresTwoFactor: false,
        accessToken: 'access-token',
      });
    });

    it('should not set refresh cookie when two-factor authentication is required', async () => {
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
    it('should refresh access token using cookie', async () => {
      const request = {
        cookies: {
          refreshToken: 'refresh-token',
        },
      };

      const result = await controller.refresh(
        request as Parameters<AuthController['refresh']>[0],
      );

      expect(authServiceMock.refresh).toHaveBeenCalledWith('refresh-token');

      expect(result).toEqual({
        accessToken: 'new-access-token',
      });
    });

    it('should throw UnauthorizedException when refresh cookie is missing', async () => {
      const request = {
        cookies: {},
      };

      await expect(
        controller.refresh(request as Parameters<AuthController['refresh']>[0]),
      ).rejects.toThrow(UnauthorizedException);

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('should delete session and clear refresh cookie', async () => {
      const request = {
        cookies: {
          refreshToken: 'refresh-token',
        },
      };

      const result = await controller.logout(
        request as Parameters<AuthController['logout']>[0],
        responseMock as unknown as Response,
      );

      expect(authServiceMock.logout).toHaveBeenCalledWith('refresh-token');

      expect(responseMock.clearCookie).toHaveBeenCalledWith('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/auth',
      });

      expect(result).toBeUndefined();
    });

    it('should clear cookie when refresh token is missing', async () => {
      const request = {
        cookies: {},
      };

      await controller.logout(
        request as Parameters<AuthController['logout']>[0],
        responseMock as unknown as Response,
      );

      expect(authServiceMock.logout).not.toHaveBeenCalled();

      expect(responseMock.clearCookie).toHaveBeenCalledWith('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/auth',
      });
    });
  });

  describe('verifyTwoFactorLogin', () => {
    it('should verify 2FA, set refresh cookie and return access token', async () => {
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
});
