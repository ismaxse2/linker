import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { HttpException, HttpStatus } from '@nestjs/common';

import { RedisService } from '../../redis/redis.service';
import { OtpCooldownService } from './otp-cooldown.service';

describe('OtpCooldownService', () => {
  let service: OtpCooldownService;

  const redisServiceMock = {
    setIfNotExists:
      jest.fn<
        (key: string, value: string, ttlSeconds: number) => Promise<boolean>
      >(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    redisServiceMock.setIfNotExists.mockResolvedValue(true);

    service = new OtpCooldownService(
      redisServiceMock as unknown as RedisService,
    );
  });

  describe('assertCanSend', () => {
    it('should create cooldown key with TTL', async () => {
      await service.assertCanSend('registration', 'user@example.com');

      expect(redisServiceMock.setIfNotExists).toHaveBeenCalledWith(
        'otp:registration:user@example.com:cooldown',
        '1',
        60,
      );
    });

    it('should normalize identifier before building key', async () => {
      await service.assertCanSend('password-reset', '  User@Example.com  ');

      expect(redisServiceMock.setIfNotExists).toHaveBeenCalledWith(
        'otp:password-reset:user@example.com:cooldown',
        '1',
        60,
      );
    });

    it('should complete when cooldown key was created', async () => {
      redisServiceMock.setIfNotExists.mockResolvedValue(true);

      await expect(
        service.assertCanSend('registration', 'user@example.com'),
      ).resolves.toBeUndefined();
    });

    it('should throw 429 when cooldown is active', async () => {
      redisServiceMock.setIfNotExists.mockResolvedValue(false);

      try {
        await service.assertCanSend('registration', 'user@example.com');

        throw new Error('Expected assertCanSend to throw');
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(HttpException);

        const httpException = error as HttpException;

        expect(httpException.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);

        expect(httpException.message).toBe(
          'Verification code was sent recently. Try again later.',
        );
      }
    });

    it('should use separate keys for different OTP purposes', async () => {
      await service.assertCanSend('email-change', 'user-id:new@example.com');

      expect(redisServiceMock.setIfNotExists).toHaveBeenCalledWith(
        'otp:email-change:user-id:new@example.com:cooldown',
        '1',
        60,
      );
    });
  });
});
