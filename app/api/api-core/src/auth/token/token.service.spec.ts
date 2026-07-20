import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';

import { RefreshTokenPayload, TokenService } from './token.service';

describe('TokenService', () => {
  let service: TokenService;

  const jwtServiceMock = {
    signAsync:
      jest.fn<
        (
          payload: Record<string, unknown>,
          options: JwtSignOptions,
        ) => Promise<string>
      >(),

    verifyAsync: jest.fn<
      <T>(
        token: string,
        options: {
          secret: string;
        },
      ) => Promise<T>
    >(),
  };

  const configServiceMock = {
    getOrThrow: jest.fn<<T = string>(key: string) => T>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    configServiceMock.getOrThrow.mockImplementation(
      <T = string>(key: string): T => {
        const config: Record<string, unknown> = {
          JWT_ACCESS_SECRET: 'test-access-secret',
          JWT_ACCESS_EXPIRES_IN: '15m',
          JWT_REFRESH_SECRET: 'test-refresh-secret',
          JWT_REFRESH_EXPIRES_IN: '30d',
        };

        return config[key] as T;
      },
    );

    jwtServiceMock.signAsync.mockResolvedValue('signed-token');

    service = new TokenService(
      jwtServiceMock as unknown as JwtService,
      configServiceMock as unknown as ConfigService,
    );
  });

  describe('constructor', () => {
    it('should load access token configuration', () => {
      expect(configServiceMock.getOrThrow).toHaveBeenCalledWith(
        'JWT_ACCESS_SECRET',
      );

      expect(configServiceMock.getOrThrow).toHaveBeenCalledWith(
        'JWT_ACCESS_EXPIRES_IN',
      );
    });

    it('should load refresh token configuration', () => {
      expect(configServiceMock.getOrThrow).toHaveBeenCalledWith(
        'JWT_REFRESH_SECRET',
      );

      expect(configServiceMock.getOrThrow).toHaveBeenCalledWith(
        'JWT_REFRESH_EXPIRES_IN',
      );
    });
  });

  describe('createAccessToken', () => {
    it('should create access token with correct payload and options', async () => {
      jwtServiceMock.signAsync.mockResolvedValue('access-token');

      const result = await service.createAccessToken(
        'user-id',
        'user@example.com',
      );

      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith(
        {
          sub: 'user-id',
          email: 'user@example.com',
          type: 'access',
        },
        {
          secret: 'test-access-secret',
          expiresIn: '15m',
        },
      );

      expect(result).toBe('access-token');
    });
  });

  describe('createRefreshToken', () => {
    it('should create refresh token with session id', async () => {
      jwtServiceMock.signAsync.mockResolvedValue('refresh-token');

      const result = await service.createRefreshToken('user-id', 'session-id');

      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith(
        {
          sub: 'user-id',
          sessionId: 'session-id',
          type: 'refresh',
        },
        {
          secret: 'test-refresh-secret',
          expiresIn: '30d',
        },
      );

      expect(result).toBe('refresh-token');
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify and return refresh token payload', async () => {
      const payload: RefreshTokenPayload = {
        sub: 'user-id',
        sessionId: 'session-id',
        type: 'refresh',
      };

      jwtServiceMock.verifyAsync.mockResolvedValue(payload);

      const result = await service.verifyRefreshToken('refresh-token');

      expect(jwtServiceMock.verifyAsync).toHaveBeenCalledWith('refresh-token', {
        secret: 'test-refresh-secret',
      });

      expect(result).toEqual(payload);
    });

    it('should reject token with invalid type', async () => {
      jwtServiceMock.verifyAsync.mockResolvedValue({
        sub: 'user-id',
        sessionId: 'session-id',
        type: 'access',
      });

      await expect(service.verifyRefreshToken('invalid-token')).rejects.toThrow(
        'Invalid refresh token type',
      );
    });
  });
});
