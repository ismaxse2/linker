import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { RedisService } from '../../redis/redis.service';
import { SessionService } from './session.service';

describe('SessionService', () => {
  let service: SessionService;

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

    service = new SessionService(redisServiceMock as unknown as RedisService);
  });

  describe('create', () => {
    it('should create session and return session id', async () => {
      const sessionId = await service.create({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(sessionId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        `auth:session:${sessionId}`,
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
        2_592_000,
      );
    });
  });

  describe('get', () => {
    it('should return stored session', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
      );

      const result = await service.get('session-id');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:session:session-id',
      );

      expect(result).toEqual({
        userId: 'user-id',
        email: 'user@example.com',
      });
    });

    it('should return null when session does not exist', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      const result = await service.get('missing-session');

      expect(result).toBeNull();
    });

    it('should delete invalid stored session data', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
        }),
      );

      const result = await service.get('invalid-session');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:invalid-session',
      );
    });

    it('should return null for non-object JSON data', async () => {
      redisServiceMock.get.mockResolvedValue(JSON.stringify('invalid-session'));

      const result = await service.get('invalid-session');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:invalid-session',
      );
    });
  });

  describe('delete', () => {
    it('should delete session', async () => {
      await service.delete('session-id');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:session-id',
      );
    });
  });
});
