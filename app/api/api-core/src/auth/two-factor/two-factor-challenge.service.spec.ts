import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { RedisService } from '../../redis/redis.service';
import { TwoFactorChallengeService } from './two-factor-challenge.service';

describe('TwoFactorChallengeService', () => {
  let service: TwoFactorChallengeService;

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

    service = new TwoFactorChallengeService(
      redisServiceMock as unknown as RedisService,
    );
  });

  describe('create', () => {
    it('should create challenge and return challenge id', async () => {
      const challengeId = await service.create({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(challengeId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        `auth:2fa-challenge:${challengeId}`,
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
        600,
      );
    });
  });

  describe('get', () => {
    it('should return stored challenge', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
      );

      const result = await service.get('challenge-id');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:2fa-challenge:challenge-id',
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
        'auth:2fa-challenge:invalid-challenge',
      );
    });

    it('should delete malformed JSON', async () => {
      redisServiceMock.get.mockResolvedValue('{invalid-json');

      const result = await service.get('invalid-json-challenge');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-challenge:invalid-json-challenge',
      );
    });
  });

  describe('delete', () => {
    it('should delete challenge', async () => {
      await service.delete('challenge-id');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-challenge:challenge-id',
      );
    });
  });
});
