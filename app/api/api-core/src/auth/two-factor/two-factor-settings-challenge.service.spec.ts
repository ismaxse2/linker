import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { RedisService } from '../../redis/redis.service';
import {
  TwoFactorSettingsChallenge,
  TwoFactorSettingsChallengeService,
} from './two-factor-settings-challenge.service';

describe('TwoFactorSettingsChallengeService', () => {
  let service: TwoFactorSettingsChallengeService;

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

    service = new TwoFactorSettingsChallengeService(
      redisServiceMock as unknown as RedisService,
    );
  });

  describe('create', () => {
    it('should save challenge in Redis and return challenge id', async () => {
      const data: TwoFactorSettingsChallenge = {
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      };

      const challengeId = await service.create(data);

      expect(challengeId).toEqual(expect.any(String));
      expect(challengeId).not.toHaveLength(0);

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        `auth:2fa-settings-challenge:${challengeId}`,
        JSON.stringify(data),
        10 * 60,
      );
    });

    it('should create challenge for disabling 2FA', async () => {
      const data: TwoFactorSettingsChallenge = {
        userId: 'user-id',
        email: 'user@example.com',
        action: 'disable',
      };

      const challengeId = await service.create(data);

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        `auth:2fa-settings-challenge:${challengeId}`,
        JSON.stringify(data),
        10 * 60,
      );
    });

    it('should propagate Redis error when saving fails', async () => {
      redisServiceMock.set.mockRejectedValue(new Error('Redis error'));

      await expect(
        service.create({
          userId: 'user-id',
          email: 'user@example.com',
          action: 'enable',
        }),
      ).rejects.toThrow('Redis error');
    });
  });

  describe('get', () => {
    it('should return challenge stored in Redis', async () => {
      const challenge: TwoFactorSettingsChallenge = {
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      };

      redisServiceMock.get.mockResolvedValue(JSON.stringify(challenge));

      const result = await service.get('challenge-id');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );

      expect(result).toEqual(challenge);
      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should return disable challenge stored in Redis', async () => {
      const challenge: TwoFactorSettingsChallenge = {
        userId: 'user-id',
        email: 'user@example.com',
        action: 'disable',
      };

      redisServiceMock.get.mockResolvedValue(JSON.stringify(challenge));

      const result = await service.get('challenge-id');

      expect(result).toEqual(challenge);
      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should return null when challenge does not exist', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      const result = await service.get('missing-challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should delete challenge and return null when JSON is invalid', async () => {
      redisServiceMock.get.mockResolvedValue('{invalid-json');

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should delete challenge when stored value is null JSON', async () => {
      redisServiceMock.get.mockResolvedValue('null');

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should delete challenge when userId is missing', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          email: 'user@example.com',
          action: 'enable',
        }),
      );

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should delete challenge when email is missing', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          action: 'enable',
        }),
      );

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should delete challenge when action is invalid', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
          action: 'change',
        }),
      );

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should delete challenge when userId has invalid type', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 123,
          email: 'user@example.com',
          action: 'enable',
        }),
      );

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should delete challenge when email has invalid type', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          email: 123,
          action: 'enable',
        }),
      );

      const result = await service.get('challenge-id');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should propagate Redis error when reading fails', async () => {
      redisServiceMock.get.mockRejectedValue(new Error('Redis error'));

      await expect(service.get('challenge-id')).rejects.toThrow('Redis error');

      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should propagate Redis error when deleting corrupted challenge fails', async () => {
      redisServiceMock.get.mockResolvedValue('{invalid-json');

      redisServiceMock.delete.mockRejectedValue(
        new Error('Redis delete error'),
      );

      await expect(service.get('challenge-id')).rejects.toThrow(
        'Redis delete error',
      );
    });
  });

  describe('delete', () => {
    it('should delete challenge from Redis', async () => {
      await service.delete('challenge-id');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:2fa-settings-challenge:challenge-id',
      );
    });

    it('should propagate Redis error when deleting fails', async () => {
      redisServiceMock.delete.mockRejectedValue(new Error('Redis error'));

      await expect(service.delete('challenge-id')).rejects.toThrow(
        'Redis error',
      );
    });
  });
});
