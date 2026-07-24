import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { RedisService } from '../../redis/redis.service';
import {
  EmailChangeChallenge,
  EmailChangeChallengeService,
} from './email-change-challenge.service';

describe('EmailChangeChallengeService', () => {
  let service: EmailChangeChallengeService;

  const redisServiceMock = {
    set: jest.fn<
      (key: string, value: string, ttlSeconds?: number) => Promise<void>
    >(),
    get: jest.fn<(key: string) => Promise<string | null>>(),
    delete: jest.fn<(key: string) => Promise<void>>(),
  };

  const challenge: EmailChangeChallenge = {
    userId: 'user-id',
    currentEmail: 'current@example.com',
    newEmail: 'new@example.com',
    step: 'verify-current-email',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    redisServiceMock.set.mockResolvedValue(undefined);
    redisServiceMock.get.mockResolvedValue(null);
    redisServiceMock.delete.mockResolvedValue(undefined);

    service = new EmailChangeChallengeService(
      redisServiceMock as unknown as RedisService,
    );
  });

  it('should create challenge with TTL', async () => {
    const challengeId = await service.create(challenge);

    expect(challengeId).toEqual(expect.any(String));

    expect(redisServiceMock.set).toHaveBeenCalledWith(
      `auth:email-change-challenge:${challengeId}`,
      JSON.stringify(challenge),
      600,
    );
  });

  it('should return stored challenge', async () => {
    redisServiceMock.get.mockResolvedValue(JSON.stringify(challenge));

    const result = await service.get('challenge-id');

    expect(result).toEqual(challenge);

    expect(redisServiceMock.get).toHaveBeenCalledWith(
      'auth:email-change-challenge:challenge-id',
    );
  });

  it('should return null when challenge does not exist', async () => {
    redisServiceMock.get.mockResolvedValue(null);

    await expect(service.get('missing-challenge-id')).resolves.toBeNull();
  });

  it('should delete malformed challenge', async () => {
    redisServiceMock.get.mockResolvedValue('invalid-json');

    await expect(service.get('challenge-id')).resolves.toBeNull();

    expect(redisServiceMock.delete).toHaveBeenCalledWith(
      'auth:email-change-challenge:challenge-id',
    );
  });

  it('should delete challenge with invalid structure', async () => {
    redisServiceMock.get.mockResolvedValue(
      JSON.stringify({
        userId: 'user-id',
      }),
    );

    await expect(service.get('challenge-id')).resolves.toBeNull();

    expect(redisServiceMock.delete).toHaveBeenCalledWith(
      'auth:email-change-challenge:challenge-id',
    );
  });

  it('should update challenge and refresh TTL', async () => {
    const updatedChallenge: EmailChangeChallenge = {
      ...challenge,
      step: 'verify-new-email',
    };

    await service.update('challenge-id', updatedChallenge);

    expect(redisServiceMock.set).toHaveBeenCalledWith(
      'auth:email-change-challenge:challenge-id',
      JSON.stringify(updatedChallenge),
      600,
    );
  });

  it('should delete challenge', async () => {
    await service.delete('challenge-id');

    expect(redisServiceMock.delete).toHaveBeenCalledWith(
      'auth:email-change-challenge:challenge-id',
    );
  });
});
