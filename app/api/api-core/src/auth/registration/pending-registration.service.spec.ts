import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { RedisService } from '../../redis/redis.service';
import { PendingRegistrationService } from './pending-registration.service';

describe('PendingRegistrationService', () => {
  let service: PendingRegistrationService;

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

    service = new PendingRegistrationService(
      redisServiceMock as unknown as RedisService,
    );
  });

  describe('save', () => {
    it('should save pending registration with TTL', async () => {
      await service.save({
        email: 'user@example.com',
        passwordHash: 'hashed-password',
      });

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
        JSON.stringify({
          email: 'user@example.com',
          passwordHash: 'hashed-password',
        }),
        600,
      );
    });

    it('should normalize email before saving', async () => {
      await service.save({
        email: '  User@Example.com  ',
        passwordHash: 'hashed-password',
      });

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
        JSON.stringify({
          email: 'user@example.com',
          passwordHash: 'hashed-password',
        }),
        600,
      );
    });
  });

  describe('get', () => {
    it('should return pending registration', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          email: 'user@example.com',
          passwordHash: 'hashed-password',
        }),
      );

      const result = await service.get('user@example.com');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
      );

      expect(result).toEqual({
        email: 'user@example.com',
        passwordHash: 'hashed-password',
      });
    });

    it('should normalize email before searching', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      await service.get('  User@Example.com  ');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
      );
    });

    it('should return null when registration does not exist', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      const result = await service.get('user@example.com');

      expect(result).toBeNull();
    });

    it('should delete invalid stored data', async () => {
      redisServiceMock.get.mockResolvedValue(
        JSON.stringify({
          email: 'user@example.com',
        }),
      );

      const result = await service.get('user@example.com');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
      );
    });

    it('should return null for non-object JSON data', async () => {
      redisServiceMock.get.mockResolvedValue(JSON.stringify('invalid-data'));

      const result = await service.get('user@example.com');

      expect(result).toBeNull();

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
      );
    });
  });

  describe('delete', () => {
    it('should delete pending registration', async () => {
      await service.delete('user@example.com');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
      );
    });

    it('should normalize email before deleting', async () => {
      await service.delete('  User@Example.com  ');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'auth:pending-registration:user@example.com',
      );
    });
  });
});
