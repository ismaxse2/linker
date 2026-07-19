import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { User } from '../users/entities/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  const authServiceMock = {
    startRegistration:
      jest.fn<(data: { email: string; password: string }) => Promise<void>>(),

    verifyRegistration:
      jest.fn<(data: { email: string; code: string }) => Promise<User>>(),

    resendRegistrationOtp:
      jest.fn<(data: { email: string }) => Promise<void>>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    authServiceMock.startRegistration.mockResolvedValue(undefined);
    authServiceMock.resendRegistrationOtp.mockResolvedValue(undefined);

    controller = new AuthController(authServiceMock as unknown as AuthService);
  });

  describe('startRegistration', () => {
    it('should pass registration data to AuthService', async () => {
      const dto = {
        email: 'user@example.com',
        password: 'StrongPassword123!',
      };

      const result = await controller.startRegistration(dto);

      expect(authServiceMock.startRegistration).toHaveBeenCalledWith(dto);
      expect(result).toBeUndefined();
    });
  });

  describe('verifyRegistration', () => {
    it('should verify registration and return safe user data', async () => {
      const createdUser: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T13:14:41.355Z'),
        updatedAt: new Date('2026-07-19T13:14:41.355Z'),
      };

      authServiceMock.verifyRegistration.mockResolvedValue(createdUser);

      const result = await controller.verifyRegistration({
        email: 'user@example.com',
        code: '020149',
      });

      expect(authServiceMock.verifyRegistration).toHaveBeenCalledWith({
        email: 'user@example.com',
        code: '020149',
      });

      expect(result).toEqual({
        id: 'user-id',
        email: 'user@example.com',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T13:14:41.355Z'),
      });

      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('updatedAt');
    });
  });

  describe('resendRegistrationOtp', () => {
    it('should pass email to AuthService', async () => {
      const dto = {
        email: 'user@example.com',
      };

      const result = await controller.resendRegistrationOtp(dto);

      expect(authServiceMock.resendRegistrationOtp).toHaveBeenCalledWith(dto);

      expect(result).toBeUndefined();
    });
  });
});
