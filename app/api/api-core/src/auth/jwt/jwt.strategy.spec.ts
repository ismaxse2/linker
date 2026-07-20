import { describe, expect, it, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';

import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const configServiceMock = {
    getOrThrow: jest.fn<(key: string) => string>(),
  };

  it('should return authenticated user from JWT payload', () => {
    configServiceMock.getOrThrow.mockReturnValue('test-access-secret');

    const strategy = new JwtStrategy(
      configServiceMock as unknown as ConfigService,
    );

    const result = strategy.validate({
      sub: 'user-id',
      email: 'user@example.com',
    });

    expect(configServiceMock.getOrThrow).toHaveBeenCalledWith(
      'JWT_ACCESS_SECRET',
    );

    expect(result).toEqual({
      id: 'user-id',
      email: 'user@example.com',
    });
  });
});
