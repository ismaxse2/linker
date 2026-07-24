import { describe, expect, it, jest } from '@jest/globals';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const configServiceMock = {
    getOrThrow: jest.fn<(key: string) => string>(),
  };

  const usersServiceMock = {
    findById: jest.fn<(userId: string) => Promise<User | null>>(),
  };

  function createStrategy(): JwtStrategy {
    configServiceMock.getOrThrow.mockReturnValue('test-access-secret');

    return new JwtStrategy(
      configServiceMock as unknown as ConfigService,
      usersServiceMock as unknown as UsersService,
    );
  }

  it('should return current user data from database', async () => {
    const strategy = createStrategy();

    usersServiceMock.findById.mockResolvedValue({
      id: 'user-id',
      email: 'current@example.com',
      passwordHash: 'password-hash',
      twoFactorEnabled: false,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    const result = await strategy.validate({
      sub: 'user-id',
      email: 'old-email-from-token@example.com',
    });

    expect(configServiceMock.getOrThrow).toHaveBeenCalledWith(
      'JWT_ACCESS_SECRET',
    );

    expect(usersServiceMock.findById).toHaveBeenCalledWith('user-id');

    expect(result).toEqual({
      id: 'user-id',
      email: 'current@example.com',
    });
  });

  it('should reject JWT when user no longer exists', async () => {
    const strategy = createStrategy();

    usersServiceMock.findById.mockResolvedValue(null);

    await expect(
      strategy.validate({
        sub: 'deleted-user-id',
        email: 'deleted@example.com',
      }),
    ).rejects.toThrow(new UnauthorizedException('User is not available'));

    expect(usersServiceMock.findById).toHaveBeenCalledWith('deleted-user-id');
  });
});
