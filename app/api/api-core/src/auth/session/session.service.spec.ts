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

    expire: jest.fn<(key: string, ttlSeconds: number) => Promise<void>>(),

    addToSet: jest.fn<(key: string, value: string) => Promise<void>>(),

    getSetMembers: jest.fn<(key: string) => Promise<string[]>>(),

    removeFromSet: jest.fn<(key: string, value: string) => Promise<void>>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    redisServiceMock.set.mockResolvedValue(undefined);
    redisServiceMock.get.mockResolvedValue(null);
    redisServiceMock.delete.mockResolvedValue(undefined);
    redisServiceMock.expire.mockResolvedValue(undefined);
    redisServiceMock.addToSet.mockResolvedValue(undefined);
    redisServiceMock.getSetMembers.mockResolvedValue([]);
    redisServiceMock.removeFromSet.mockResolvedValue(undefined);

    service = new SessionService(redisServiceMock as unknown as RedisService);
  });

  describe('create', () => {
    it('should create session and add it to user session index', async () => {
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

      expect(redisServiceMock.addToSet).toHaveBeenCalledWith(
        'auth:user-sessions:user-id',
        sessionId,
      );

      expect(redisServiceMock.expire).toHaveBeenCalledWith(
        'auth:user-sessions:user-id',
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
      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should delete session key when stored data is invalid', async () => {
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

    it('should delete session key when JSON is malformed', async () => {
      redisServiceMock.get.mockResolvedValue('{invalid-json');

      const result = await service.get('invalid-session');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:invalid-session',
      );
    });
  });

  describe('delete', () => {
    it('should delete session and remove it from user index', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          userId: 'user-id',
          email: 'user@example.com',
        }),
      );

      await service.delete('session-id');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:session:session-id',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:session-id',
      );

      expect(redisServiceMock.removeFromSet).toHaveBeenCalledWith(
        'auth:user-sessions:user-id',
        'session-id',
      );
    });

    it('should only delete session key when session does not exist', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      await service.delete('missing-session');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:missing-session',
      );

      expect(redisServiceMock.removeFromSet).not.toHaveBeenCalled();
    });

    it('should not remove from user index when stored session is invalid', async () => {
      redisServiceMock.get.mockResolvedValue('{invalid-json');

      await service.delete('invalid-session');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:invalid-session',
      );

      expect(redisServiceMock.removeFromSet).not.toHaveBeenCalled();
    });
  });

  describe('deleteAllByUserId', () => {
    it('should delete all user sessions and user session index', async () => {
      redisServiceMock.getSetMembers.mockResolvedValue([
        'session-id-1',
        'session-id-2',
      ]);

      await service.deleteAllByUserId('user-id');

      expect(redisServiceMock.getSetMembers).toHaveBeenCalledWith(
        'auth:user-sessions:user-id',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:session-id-1',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:session:session-id-2',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:user-sessions:user-id',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledTimes(3);
    });

    it('should delete user session index when user has no sessions', async () => {
      redisServiceMock.getSetMembers.mockResolvedValue([]);

      await service.deleteAllByUserId('user-id');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:user-sessions:user-id',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledTimes(1);
    });
  });
});
