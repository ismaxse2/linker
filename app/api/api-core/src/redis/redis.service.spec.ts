import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

import { RedisService } from './redis.service';

jest.mock('ioredis', () => ({
  __esModule: true,
  Redis: jest.fn(),
}));

describe('RedisService', () => {
  let service: RedisService;

  const redisClientMock = {
    ping: jest.fn<() => Promise<string>>(),
    quit: jest.fn<() => Promise<string>>(),

    set: jest.fn<
      (
        key: string,
        value: string,
        mode?: 'EX',
        ttlSeconds?: number,
        condition?: 'NX',
      ) => Promise<string | null>
    >(),

    get: jest.fn<(key: string) => Promise<string | null>>(),
    del: jest.fn<(key: string) => Promise<number>>(),
    incr: jest.fn<(key: string) => Promise<number>>(),

    expire: jest.fn<(key: string, ttlSeconds: number) => Promise<number>>(),
  };

  const configServiceMock = {
    getOrThrow: jest.fn<(key: string) => string>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    configServiceMock.getOrThrow.mockReturnValue('redis://localhost:6379');

    const RedisMock = Redis as unknown as jest.Mock;

    RedisMock.mockImplementation(() => redisClientMock);

    service = new RedisService(configServiceMock as unknown as ConfigService);
  });

  describe('constructor', () => {
    it('should get Redis URL from ConfigService', () => {
      expect(configServiceMock.getOrThrow).toHaveBeenCalledWith('REDIS_URL');
    });

    it('should create Redis client with configured URL', () => {
      expect(Redis).toHaveBeenCalledWith('redis://localhost:6379');
    });
  });

  describe('onModuleInit', () => {
    it('should check Redis connection', async () => {
      redisClientMock.ping.mockResolvedValue('PONG');

      await service.onModuleInit();

      expect(redisClientMock.ping).toHaveBeenCalledTimes(1);
    });
  });

  describe('onModuleDestroy', () => {
    it('should close Redis connection', async () => {
      redisClientMock.quit.mockResolvedValue('OK');

      await service.onModuleDestroy();

      expect(redisClientMock.quit).toHaveBeenCalledTimes(1);
    });
  });

  describe('set', () => {
    it('should save value without TTL', async () => {
      redisClientMock.set.mockResolvedValue('OK');

      await service.set('user:1', 'value');

      expect(redisClientMock.set).toHaveBeenCalledWith('user:1', 'value');
    });

    it('should save value with TTL', async () => {
      redisClientMock.set.mockResolvedValue('OK');

      await service.set('otp:user@example.com', '123456', 600);

      expect(redisClientMock.set).toHaveBeenCalledWith(
        'otp:user@example.com',
        '123456',
        'EX',
        600,
      );
    });
  });

  describe('get', () => {
    it('should return stored value', async () => {
      redisClientMock.get.mockResolvedValue('stored-value');

      const result = await service.get('user:1');

      expect(redisClientMock.get).toHaveBeenCalledWith('user:1');
      expect(result).toBe('stored-value');
    });

    it('should return null when key does not exist', async () => {
      redisClientMock.get.mockResolvedValue(null);

      const result = await service.get('missing-key');

      expect(redisClientMock.get).toHaveBeenCalledWith('missing-key');
      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete value', async () => {
      redisClientMock.del.mockResolvedValue(1);

      await service.delete('user:1');

      expect(redisClientMock.del).toHaveBeenCalledWith('user:1');
    });
  });

  describe('increment', () => {
    it('should increment value and return result', async () => {
      redisClientMock.incr.mockResolvedValue(3);

      const result = await service.increment('otp:attempts:user');

      expect(redisClientMock.incr).toHaveBeenCalledWith('otp:attempts:user');
      expect(result).toBe(3);
    });
  });

  describe('expire', () => {
    it('should set key expiration time', async () => {
      redisClientMock.expire.mockResolvedValue(1);

      await service.expire('otp:attempts:user', 600);

      expect(redisClientMock.expire).toHaveBeenCalledWith(
        'otp:attempts:user',
        600,
      );
    });
  });

  describe('setIfNotExists', () => {
    it('should return true when key was created', async () => {
      redisClientMock.set.mockResolvedValue('OK');

      const result = await service.setIfNotExists(
        'auth:otp:cooldown:user@example.com',
        '1',
        60,
      );

      expect(redisClientMock.set).toHaveBeenCalledWith(
        'auth:otp:cooldown:user@example.com',
        '1',
        'EX',
        60,
        'NX',
      );

      expect(result).toBe(true);
    });

    it('should return false when key already exists', async () => {
      redisClientMock.set.mockResolvedValue(null);

      const result = await service.setIfNotExists(
        'auth:otp:cooldown:user@example.com',
        '1',
        60,
      );

      expect(result).toBe(false);
    });
  });
});
