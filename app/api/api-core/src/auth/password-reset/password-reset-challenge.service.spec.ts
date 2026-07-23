import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { RedisService } from '../../redis/redis.service';
import { PasswordResetChallengeService } from './password-reset-challenge.service';

describe('PasswordResetChallengeService', () => {
  let service: PasswordResetChallengeService;

  const redisServiceMock = {
    set: jest.fn<
      (key: string, value: string, ttlSeconds?: number) => Promise<void>
    >(),

    get: jest.fn<(key: string) => Promise<string | null>>(),

    delete: jest.fn<(key: string) => Promise<void>>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    redisServiceMock.set.mockResolvedValue(undefined);
    redisServiceMock.get.mockResolvedValue(null);
    redisServiceMock.delete.mockResolvedValue(undefined);

    service = new PasswordResetChallengeService(
      redisServiceMock as unknown as RedisService,
    );
  });

  describe('create', () => {
    it('should create password reset challenge and return challenge id', async () => {
      const challengeId = await service.create({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(challengeId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        `auth:password-reset:${challengeId}`,
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
        600,
      );
    });
  });

  describe('get', () => {
    it('should return stored password reset challenge', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
      );

      const result = await service.get('challenge-id');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:password-reset:challenge-id',
      );

      expect(result).toEqual({
        userId: 'user-id',
        email: 'user@example.com',
      });
    });

    it('should return null when challenge does not exist', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      const result = await service.get('missing-challenge');

      expect(result).toBeNull();
      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should delete invalid challenge data', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
        }),
      );

      const result = await service.get('invalid-challenge');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:password-reset:invalid-challenge',
      );
    });

    it('should delete malformed JSON', async () => {
      redisServiceMock.get.mockResolvedValue('{invalid-json');

      const result = await service.get('malformed-challenge');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:password-reset:malformed-challenge',
      );
    });
  });

  describe('delete', () => {
    it('should delete password reset challenge', async () => {
      await service.delete('challenge-id');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:password-reset:challenge-id',
      );
    });
  });
});
