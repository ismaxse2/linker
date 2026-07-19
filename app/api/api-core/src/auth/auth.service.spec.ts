import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ConflictException, UnauthorizedException } from '@nestjs/common';

import { MailService } from '../mail/mail.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { OtpCooldownService } from './otp/otp-cooldown.service';
import { OtpPurpose } from './otp/otp-purpose.type';
import { OtpService } from './otp/otp.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { PendingRegistrationService } from './registration/pending-registration.service';

describe('AuthService', () => {
  let service: AuthService;

  const usersServiceMock = {
    findByEmail: jest.fn<(email: string) => Promise<User | null>>(),
    create:
      jest.fn<
        (data: { email: string; passwordHash: string }) => Promise<User>
      >(),
  };

  const passwordHasherServiceMock = {
    hash: jest.fn<(password: string) => Promise<string>>(),
  };

  const pendingRegistrationServiceMock = {
    save: jest.fn<
      (data: { email: string; passwordHash: string }) => Promise<void>
    >(),
    get: jest.fn<
      (email: string) => Promise<{
        email: string;
        passwordHash: string;
      } | null>
    >(),
    delete: jest.fn<(email: string) => Promise<void>>(),
  };

  const otpServiceMock = {
    generate:
      jest.fn<(purpose: OtpPurpose, identifier: string) => Promise<string>>(),
    verify:
      jest.fn<
        (
          purpose: OtpPurpose,
          identifier: string,
          code: string,
        ) => Promise<boolean>
      >(),
  };

  const otpCooldownServiceMock = {
    assertCanSend:
      jest.fn<(purpose: OtpPurpose, identifier: string) => Promise<void>>(),
  };

  const mailServiceMock = {
    sendMail:
      jest.fn<
        (options: {
          to: string;
          subject: string;
          text: string;
          html: string;
        }) => Promise<void>
      >(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    usersServiceMock.findByEmail.mockResolvedValue(null);
    passwordHasherServiceMock.hash.mockResolvedValue('hashed-password');

    pendingRegistrationServiceMock.save.mockResolvedValue(undefined);
    pendingRegistrationServiceMock.get.mockResolvedValue(null);
    pendingRegistrationServiceMock.delete.mockResolvedValue(undefined);

    otpServiceMock.generate.mockResolvedValue('123456');
    otpServiceMock.verify.mockResolvedValue(true);

    otpCooldownServiceMock.assertCanSend.mockResolvedValue(undefined);

    mailServiceMock.sendMail.mockResolvedValue(undefined);

    service = new AuthService(
      usersServiceMock as unknown as UsersService,
      passwordHasherServiceMock as unknown as PasswordHasherService,
      pendingRegistrationServiceMock as unknown as PendingRegistrationService,
      otpServiceMock as unknown as OtpService,
      otpCooldownServiceMock as unknown as OtpCooldownService,
      mailServiceMock as unknown as MailService,
    );
  });

  describe('startRegistration', () => {
    it('should start registration and send OTP email', async () => {
      await service.startRegistration({
        email: '  User@Example.com  ',
        password: 'StrongPassword123!',
      });

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(passwordHasherServiceMock.hash).toHaveBeenCalledWith(
        'StrongPassword123!',
      );

      expect(pendingRegistrationServiceMock.save).toHaveBeenCalledWith({
        email: 'user@example.com',
        passwordHash: 'hashed-password',
      });

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'registration',
        'user@example.com',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'registration',
        'user@example.com',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Подтверждение регистрации в Linker',
          text: expect.stringContaining('123456'),
          html: expect.stringContaining('123456'),
        }),
      );
    });

    it('should throw ConflictException when user already exists', async () => {
      const existingUser: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T10:00:00.000Z'),
        updatedAt: new Date('2026-07-19T10:00:00.000Z'),
      };

      usersServiceMock.findByEmail.mockResolvedValue(existingUser);

      await expect(
        service.startRegistration({
          email: 'user@example.com',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow(ConflictException);

      expect(passwordHasherServiceMock.hash).not.toHaveBeenCalled();
      expect(pendingRegistrationServiceMock.save).not.toHaveBeenCalled();
      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();
      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should not generate OTP when cooldown check fails', async () => {
      otpCooldownServiceMock.assertCanSend.mockRejectedValue(
        new Error('Cooldown active'),
      );

      await expect(
        service.startRegistration({
          email: 'user@example.com',
          password: 'StrongPassword123!',
        }),
      ).rejects.toThrow('Cooldown active');

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('verifyRegistration', () => {
    const pendingRegistration = {
      email: 'user@example.com',
      passwordHash: 'hashed-password',
    };

    const createdUser: User = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'hashed-password',
      twoFactorEnabled: false,
      createdAt: new Date('2026-07-19T13:14:41.355Z'),
      updatedAt: new Date('2026-07-19T13:14:41.355Z'),
    };

    beforeEach(() => {
      usersServiceMock.findByEmail.mockResolvedValue(null);
      pendingRegistrationServiceMock.get.mockResolvedValue(pendingRegistration);
      otpServiceMock.verify.mockResolvedValue(true);
      usersServiceMock.create.mockResolvedValue(createdUser);
      pendingRegistrationServiceMock.delete.mockResolvedValue(undefined);
    });

    it('should create user after successful OTP verification', async () => {
      const result = await service.verifyRegistration({
        email: '  User@Example.com  ',
        code: '020149',
      });

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(pendingRegistrationServiceMock.get).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(otpServiceMock.verify).toHaveBeenCalledWith(
        'registration',
        'user@example.com',
        '020149',
      );

      expect(usersServiceMock.create).toHaveBeenCalledWith({
        email: 'user@example.com',
        passwordHash: 'hashed-password',
      });

      expect(pendingRegistrationServiceMock.delete).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(result).toEqual(createdUser);
    });

    it('should throw ConflictException when user already exists', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(createdUser);

      await expect(
        service.verifyRegistration({
          email: 'user@example.com',
          code: '020149',
        }),
      ).rejects.toThrow(ConflictException);

      expect(pendingRegistrationServiceMock.get).not.toHaveBeenCalled();
      expect(otpServiceMock.verify).not.toHaveBeenCalled();
      expect(usersServiceMock.create).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when registration session expired', async () => {
      pendingRegistrationServiceMock.get.mockResolvedValue(null);

      await expect(
        service.verifyRegistration({
          email: 'user@example.com',
          code: '020149',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpServiceMock.verify).not.toHaveBeenCalled();
      expect(usersServiceMock.create).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when OTP is invalid', async () => {
      otpServiceMock.verify.mockResolvedValue(false);

      await expect(
        service.verifyRegistration({
          email: 'user@example.com',
          code: '000000',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(usersServiceMock.create).not.toHaveBeenCalled();
      expect(pendingRegistrationServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should not delete pending registration when user creation fails', async () => {
      usersServiceMock.create.mockRejectedValue(new Error('Database error'));

      await expect(
        service.verifyRegistration({
          email: 'user@example.com',
          code: '020149',
        }),
      ).rejects.toThrow('Database error');

      expect(pendingRegistrationServiceMock.delete).not.toHaveBeenCalled();
    });
  });

  describe('resendRegistrationOtp', () => {
    const pendingRegistration = {
      email: 'user@example.com',
      passwordHash: 'hashed-password',
    };

    beforeEach(() => {
      usersServiceMock.findByEmail.mockResolvedValue(null);
      pendingRegistrationServiceMock.get.mockResolvedValue(pendingRegistration);
      otpCooldownServiceMock.assertCanSend.mockResolvedValue(undefined);
      otpServiceMock.generate.mockResolvedValue('654321');
      mailServiceMock.sendMail.mockResolvedValue(undefined);
    });

    it('should generate and send a new registration OTP', async () => {
      await service.resendRegistrationOtp({
        email: '  User@Example.com  ',
      });

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(pendingRegistrationServiceMock.get).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'registration',
        'user@example.com',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'registration',
        'user@example.com',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Подтверждение регистрации в Linker',
          text: expect.stringContaining('654321'),
          html: expect.stringContaining('654321'),
        }),
      );
    });

    it('should throw ConflictException when user already exists', async () => {
      const existingUser: User = {
        id: 'user-id',
        email: 'user@example.com',
        passwordHash: 'hashed-password',
        twoFactorEnabled: false,
        createdAt: new Date('2026-07-19T10:00:00.000Z'),
        updatedAt: new Date('2026-07-19T10:00:00.000Z'),
      };

      usersServiceMock.findByEmail.mockResolvedValue(existingUser);

      await expect(
        service.resendRegistrationOtp({
          email: 'user@example.com',
        }),
      ).rejects.toThrow(ConflictException);

      expect(pendingRegistrationServiceMock.get).not.toHaveBeenCalled();
      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();
      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when registration session expired', async () => {
      pendingRegistrationServiceMock.get.mockResolvedValue(null);

      await expect(
        service.resendRegistrationOtp({
          email: 'user@example.com',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();
      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should not generate OTP when cooldown check fails', async () => {
      otpCooldownServiceMock.assertCanSend.mockRejectedValue(
        new Error('Cooldown active'),
      );

      await expect(
        service.resendRegistrationOtp({
          email: 'user@example.com',
        }),
      ).rejects.toThrow('Cooldown active');

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });
});
