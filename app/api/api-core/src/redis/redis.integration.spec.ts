import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

describe('RedisService integration', () => {
  let service: RedisService;

  const testKey = 'test:redis-service';

  beforeAll(async () => {
    const configService = {
      getOrThrow: jest.fn(() => 'redis://localhost:6379'),
    };

    service = new RedisService(configService as unknown as ConfigService);

    await service.onModuleInit();
  });

  afterEach(async () => {
    await service.delete(testKey);
  });

  afterAll(async () => {
    await service.onModuleDestroy();
  });

  it('should save and read a value', async () => {
    await service.set(testKey, 'value');

    const result = await service.get(testKey);

    expect(result).toBe('value');
  });

  it('should save a value with TTL', async () => {
    await service.set(testKey, 'value', 60);

    const result = await service.get(testKey);

    expect(result).toBe('value');
  });

  it('should increment a value', async () => {
    const firstResult = await service.increment(testKey);
    const secondResult = await service.increment(testKey);

    expect(firstResult).toBe(1);
    expect(secondResult).toBe(2);
  });

  it('should delete a value', async () => {
    await service.set(testKey, 'value');
    await service.delete(testKey);

    const result = await service.get(testKey);

    expect(result).toBeNull();
  });
});
