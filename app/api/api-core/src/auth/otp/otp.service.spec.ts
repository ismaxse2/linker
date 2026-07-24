import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';
import { OtpService } from './otp.service';

describe('OtpService', () => {
  let service: OtpService;

  const redisServiceMock = {
    set: jest.fn<
      (key: string, value: string, ttlSeconds?: number) => Promise<void>
    >(),
    get: jest.fn<(key: string) => Promise<string | null>>(),
    delete: jest.fn<(key: string) => Promise<void>>(),
    increment: jest.fn<(key: string) => Promise<number>>(),
    expire: jest.fn<(key: string, ttlSeconds: number) => Promise<void>>(),
  };

  const configServiceMock = {
    getOrThrow: jest.fn<(key: string) => string>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    configServiceMock.getOrThrow.mockReturnValue('test-otp-secret');

    redisServiceMock.set.mockResolvedValue(undefined);
    redisServiceMock.get.mockResolvedValue(null);
    redisServiceMock.delete.mockResolvedValue(undefined);
    redisServiceMock.increment.mockResolvedValue(1);
    redisServiceMock.expire.mockResolvedValue(undefined);

    service = new OtpService(
      redisServiceMock as unknown as RedisService,
      configServiceMock as unknown as ConfigService,
    );
  });

  describe('constructor', () => {
    it('should get OTP secret from ConfigService', () => {
      expect(configServiceMock.getOrThrow).toHaveBeenCalledWith('OTP_SECRET');
    });
  });

  describe('generate', () => {
    it('should generate a six-digit code', async () => {
      const code = await service.generate('registration', 'user@example.com');

      expect(code).toMatch(/^\d{6}$/);
    });

    it('should store hashed code with TTL', async () => {
      const code = await service.generate('registration', 'user@example.com');

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        'otp:registration:user@example.com',
        expect.any(String),
        600,
      );

      const storedHash = redisServiceMock.set.mock.calls[0][1];

      expect(storedHash).not.toBe(code);
      expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should remove previous attempts counter', async () => {
      await service.generate('registration', 'user@example.com');

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:registration:user@example.com:attempts',
      );
    });

    it('should trim identifier before building Redis keys', async () => {
      await service.generate('password-reset', '  user@example.com  ');

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        'otp:password-reset:user@example.com',
        expect.any(String),
        600,
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:password-reset:user@example.com:attempts',
      );
    });

    it('should use separate keys for different purposes', async () => {
      await service.generate('email-change', 'user-id:new@example.com');

      expect(redisServiceMock.set).toHaveBeenCalledWith(
        'otp:email-change:user-id:new@example.com',
        expect.any(String),
        600,
      );
    });
  });

  describe('verify', () => {
    it('should return false when OTP does not exist', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      const result = await service.verify(
        'registration',
        'user@example.com',
        '123456',
      );

      expect(result).toBe(false);
      expect(redisServiceMock.increment).not.toHaveBeenCalled();
      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should return true for a valid code', async () => {
      const code = await service.generate('registration', 'user@example.com');

      const storedHash = redisServiceMock.set.mock.calls[0][1];

      jest.clearAllMocks();

      redisServiceMock.get.mockResolvedValue(storedHash);
      redisServiceMock.increment.mockResolvedValue(1);
      redisServiceMock.expire.mockResolvedValue(undefined);
      redisServiceMock.delete.mockResolvedValue(undefined);

      const result = await service.verify(
        'registration',
        'user@example.com',
        code,
      );

      expect(result).toBe(true);
    });

    it('should delete OTP and attempts after successful verification', async () => {
      const code = await service.generate('registration', 'user@example.com');

      const storedHash = redisServiceMock.set.mock.calls[0][1];

      jest.clearAllMocks();

      redisServiceMock.get.mockResolvedValue(storedHash);
      redisServiceMock.increment.mockResolvedValue(1);
      redisServiceMock.expire.mockResolvedValue(undefined);
      redisServiceMock.delete.mockResolvedValue(undefined);

      await service.verify('registration', 'user@example.com', code);

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:registration:user@example.com',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:registration:user@example.com:attempts',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledTimes(2);
    });

    it('should return false for an invalid code', async () => {
      const validCode = await service.generate(
        'registration',
        'user@example.com',
      );

      const storedHash = redisServiceMock.set.mock.calls[0][1];

      jest.clearAllMocks();

      redisServiceMock.get.mockResolvedValue(storedHash);
      redisServiceMock.increment.mockResolvedValue(1);
      redisServiceMock.expire.mockResolvedValue(undefined);

      const invalidCode = validCode === '000000' ? '000001' : '000000';

      const result = await service.verify(
        'registration',
        'user@example.com',
        invalidCode,
      );

      expect(result).toBe(false);
      expect(redisServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should set TTL for attempts counter after first attempt', async () => {
      redisServiceMock.get.mockResolvedValue('invalid-hash');
      redisServiceMock.increment.mockResolvedValue(1);

      await service.verify('password-reset', 'user@example.com', '123456');

      expect(redisServiceMock.expire).toHaveBeenCalledWith(
        'otp:password-reset:user@example.com:attempts',
        600,
      );
    });

    it('should not reset attempts TTL after subsequent attempts', async () => {
      redisServiceMock.get.mockResolvedValue('invalid-hash');
      redisServiceMock.increment.mockResolvedValue(2);

      await service.verify('password-reset', 'user@example.com', '123456');

      expect(redisServiceMock.expire).not.toHaveBeenCalled();
    });

    it('should delete challenge when maximum attempts are exceeded', async () => {
      redisServiceMock.get.mockResolvedValue('stored-hash');
      redisServiceMock.increment.mockResolvedValue(5);

      const result = await service.verify(
        'two-factor-auth',
        'login-challenge-id',
        '123456',
      );

      expect(result).toBe(false);

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:two-factor-auth:login-challenge-id',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:two-factor-auth:login-challenge-id:attempts',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledTimes(2);
    });

    it('should trim identifier before verification', async () => {
      redisServiceMock.get.mockResolvedValue(null);

      await service.verify('registration', '  user@example.com  ', '123456');

      expect(redisServiceMock.get).toHaveBeenCalledWith(
        'otp:registration:user@example.com',
      );
    });

    it('should allow valid code on the fifth attempt', async () => {
      const code = await service.generate(
        'registration',
        'fifth-attempt@example.com',
      );

      const storedHash = redisServiceMock.set.mock.calls[0][1];

      jest.clearAllMocks();

      redisServiceMock.get.mockResolvedValue(storedHash);
      redisServiceMock.increment
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(4)
        .mockResolvedValueOnce(5);

      redisServiceMock.expire.mockResolvedValue(undefined);
      redisServiceMock.delete.mockResolvedValue(undefined);

      const invalidCodes = ['000001', '000002', '000003', '000004'].map(
        (invalidCode) => (invalidCode === code ? '999999' : invalidCode),
      );

      for (const invalidCode of invalidCodes) {
        await expect(
          service.verify(
            'registration',
            'fifth-attempt@example.com',
            invalidCode,
          ),
        ).resolves.toBe(false);
      }

      await expect(
        service.verify('registration', 'fifth-attempt@example.com', code),
      ).resolves.toBe(true);

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:registration:fifth-attempt@example.com',
      );

      expect(redisServiceMock.delete).toHaveBeenCalledWith(
        'otp:registration:fifth-attempt@example.com:attempts',
      );
    });
  });
});
