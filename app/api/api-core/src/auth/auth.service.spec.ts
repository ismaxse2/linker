import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { MailService } from '../mail/mail.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { OtpCooldownService } from './otp/otp-cooldown.service';
import { OtpPurpose } from './otp/otp-purpose.type';
import { OtpService } from './otp/otp.service';
import { PendingRegistrationService } from './registration/pending-registration.service';
import { SessionService } from './session/session.service';
import { TokenService } from './token/token.service';
import { TwoFactorChallengeService } from './two-factor/two-factor-challenge.service';
import { PasswordResetChallengeService } from './password-reset/password-reset-challenge.service';
import { TwoFactorSettingsChallengeService } from './two-factor/two-factor-settings-challenge.service';
import { EmailChangeChallengeService } from './email-change/email-change-challenge.service';

describe('AuthService', () => {
  let service: AuthService;

  const usersServiceMock = {
    findById: jest.fn<(userId: string) => Promise<User | null>>(),

    findByEmail: jest.fn<(email: string) => Promise<User | null>>(),

    create:
      jest.fn<
        (data: { email: string; passwordHash: string }) => Promise<User>
      >(),

    updateEmail: jest.fn<(userId: string, email: string) => Promise<void>>(),

    updatePasswordHash:
      jest.fn<(userId: string, passwordHash: string) => Promise<void>>(),

    updateTwoFactorEnabled:
      jest.fn<(userId: string, enabled: boolean) => Promise<void>>(),
  };

  const passwordHasherServiceMock = {
    hash: jest.fn<(password: string) => Promise<string>>(),
    verify:
      jest.fn<(passwordHash: string, password: string) => Promise<boolean>>(),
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

  const sessionServiceMock = {
    create:
      jest.fn<(data: { userId: string; email: string }) => Promise<string>>(),

    get: jest.fn<
      (sessionId: string) => Promise<{
        userId: string;
        email: string;
      } | null>
    >(),

    delete: jest.fn<(sessionId: string) => Promise<void>>(),

    deleteAllByUserId: jest.fn<(userId: string) => Promise<void>>(),
  };

  const tokenServiceMock = {
    createAccessToken:
      jest.fn<(userId: string, email: string) => Promise<string>>(),

    createRefreshToken:
      jest.fn<(userId: string, sessionId: string) => Promise<string>>(),

    verifyRefreshToken: jest.fn<
      (token: string) => Promise<{
        sub: string;
        sessionId: string;
        type: 'refresh';
      }>
    >(),
  };

  const twoFactorChallengeServiceMock = {
    create:
      jest.fn<(data: { userId: string; email: string }) => Promise<string>>(),

    get: jest.fn<
      (challengeId: string) => Promise<{
        userId: string;
        email: string;
      } | null>
    >(),

    delete: jest.fn<(challengeId: string) => Promise<void>>(),
  };

  const passwordResetChallengeServiceMock = {
    create:
      jest.fn<(data: { userId: string; email: string }) => Promise<string>>(),

    get: jest.fn<
      (challengeId: string) => Promise<{
        userId: string;
        email: string;
      } | null>
    >(),

    delete: jest.fn<(challengeId: string) => Promise<void>>(),
  };

  const twoFactorSettingsChallengeServiceMock = {
    create:
      jest.fn<
        (data: {
          userId: string;
          email: string;
          action: 'enable' | 'disable';
        }) => Promise<string>
      >(),

    get: jest.fn<
      (challengeId: string) => Promise<{
        userId: string;
        email: string;
        action: 'enable' | 'disable';
      } | null>
    >(),

    delete: jest.fn<(challengeId: string) => Promise<void>>(),
  };

  const emailChangeChallengeServiceMock = {
    create:
      jest.fn<
        (data: {
          userId: string;
          currentEmail: string;
          newEmail: string;
          step: 'verify-current-email' | 'verify-new-email';
        }) => Promise<string>
      >(),

    get: jest.fn<
      (challengeId: string) => Promise<{
        userId: string;
        currentEmail: string;
        newEmail: string;
        step: 'verify-current-email' | 'verify-new-email';
      } | null>
    >(),

    update: jest.fn<
      (
        challengeId: string,
        data: {
          userId: string;
          currentEmail: string;
          newEmail: string;
          step: 'verify-current-email' | 'verify-new-email';
        },
      ) => Promise<void>
    >(),

    delete: jest.fn<(challengeId: string) => Promise<void>>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    usersServiceMock.findByEmail.mockResolvedValue(null);

    passwordHasherServiceMock.hash.mockResolvedValue('hashed-password');
    passwordHasherServiceMock.verify.mockResolvedValue(true);

    pendingRegistrationServiceMock.save.mockResolvedValue(undefined);
    pendingRegistrationServiceMock.get.mockResolvedValue(null);
    pendingRegistrationServiceMock.delete.mockResolvedValue(undefined);

    otpServiceMock.generate.mockResolvedValue('123456');
    otpServiceMock.verify.mockResolvedValue(true);

    otpCooldownServiceMock.assertCanSend.mockResolvedValue(undefined);

    mailServiceMock.sendMail.mockResolvedValue(undefined);

    sessionServiceMock.create.mockResolvedValue('session-id');

    tokenServiceMock.createAccessToken.mockResolvedValue('access-token');
    tokenServiceMock.createRefreshToken.mockResolvedValue('refresh-token');

    sessionServiceMock.get.mockResolvedValue({
      userId: 'user-id',
      email: 'user@example.com',
    });
    sessionServiceMock.deleteAllByUserId.mockResolvedValue(undefined);

    tokenServiceMock.verifyRefreshToken.mockResolvedValue({
      sub: 'user-id',
      sessionId: 'session-id',
      type: 'refresh',
    });

    sessionServiceMock.delete.mockResolvedValue(undefined);

    twoFactorChallengeServiceMock.create.mockResolvedValue('challenge-id');
    twoFactorChallengeServiceMock.get.mockResolvedValue({
      userId: 'user-id',
      email: 'user@example.com',
    });
    twoFactorChallengeServiceMock.delete.mockResolvedValue(undefined);

    passwordResetChallengeServiceMock.create.mockResolvedValue(
      'password-reset-challenge-id',
    );

    passwordResetChallengeServiceMock.get.mockResolvedValue({
      userId: 'user-id',
      email: 'user@example.com',
    });

    passwordResetChallengeServiceMock.delete.mockResolvedValue(undefined);

    usersServiceMock.updatePasswordHash.mockResolvedValue(undefined);

    twoFactorSettingsChallengeServiceMock.create.mockResolvedValue(
      'two-factor-settings-challenge-id',
    );

    twoFactorSettingsChallengeServiceMock.get.mockResolvedValue(null);

    twoFactorSettingsChallengeServiceMock.delete.mockResolvedValue(undefined);

    usersServiceMock.updateTwoFactorEnabled.mockResolvedValue(undefined);

    emailChangeChallengeServiceMock.create.mockResolvedValue(
      'email-change-challenge-id',
    );

    emailChangeChallengeServiceMock.get.mockResolvedValue(null);

    emailChangeChallengeServiceMock.update.mockResolvedValue(undefined);

    emailChangeChallengeServiceMock.delete.mockResolvedValue(undefined);

    usersServiceMock.findById.mockResolvedValue(null);
    usersServiceMock.findByEmail.mockResolvedValue(null);
    usersServiceMock.updateEmail.mockResolvedValue(undefined);

    sessionServiceMock.deleteAllByUserId.mockResolvedValue(undefined);

    emailChangeChallengeServiceMock.delete.mockResolvedValue(undefined);

    service = new AuthService(
      usersServiceMock as unknown as UsersService,
      passwordHasherServiceMock,
      pendingRegistrationServiceMock as unknown as PendingRegistrationService,
      otpServiceMock as unknown as OtpService,
      otpCooldownServiceMock as unknown as OtpCooldownService,
      mailServiceMock as unknown as MailService,
      passwordResetChallengeServiceMock as unknown as PasswordResetChallengeService,
      twoFactorChallengeServiceMock as unknown as TwoFactorChallengeService,
      twoFactorSettingsChallengeServiceMock as unknown as TwoFactorSettingsChallengeService,
      emailChangeChallengeServiceMock as unknown as EmailChangeChallengeService,
      sessionServiceMock as unknown as SessionService,
      tokenServiceMock as unknown as TokenService,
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

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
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

  describe('validateCredentials', () => {
    const user: User = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'hashed-password',
      twoFactorEnabled: false,
      createdAt: new Date('2026-07-19T13:14:41.355Z'),
      updatedAt: new Date('2026-07-19T13:14:41.355Z'),
    };

    it('should validate email and password', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);
      passwordHasherServiceMock.verify.mockResolvedValue(true);

      const result = await service.validateCredentials(
        '  User@Example.com  ',
        'StrongPassword123!',
      );

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(passwordHasherServiceMock.verify).toHaveBeenCalledWith(
        'hashed-password',
        'StrongPassword123!',
      );

      expect(result).toEqual({
        user,
        requiresTwoFactor: false,
      });
    });

    it('should return requiresTwoFactor true when 2FA is enabled', async () => {
      const twoFactorUser: User = {
        ...user,
        twoFactorEnabled: true,
      };

      usersServiceMock.findByEmail.mockResolvedValue(twoFactorUser);
      passwordHasherServiceMock.verify.mockResolvedValue(true);

      const result = await service.validateCredentials(
        'user@example.com',
        'StrongPassword123!',
      );

      expect(result).toEqual({
        user: twoFactorUser,
        requiresTwoFactor: true,
      });
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(null);

      await expect(
        service.validateCredentials(
          'missing@example.com',
          'StrongPassword123!',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(passwordHasherServiceMock.verify).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when password is invalid', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);
      passwordHasherServiceMock.verify.mockResolvedValue(false);

      await expect(
        service.validateCredentials('user@example.com', 'WrongPassword123!'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should use the same error message for missing user and invalid password', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(null);

      await expect(
        service.validateCredentials(
          'missing@example.com',
          'StrongPassword123!',
        ),
      ).rejects.toThrow('Invalid email or password');

      usersServiceMock.findByEmail.mockResolvedValue(user);
      passwordHasherServiceMock.verify.mockResolvedValue(false);

      await expect(
        service.validateCredentials('user@example.com', 'WrongPassword123!'),
      ).rejects.toThrow('Invalid email or password');
    });
  });

  describe('login', () => {
    const user: User = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'hashed-password',
      twoFactorEnabled: false,
      createdAt: new Date('2026-07-19T13:14:41.355Z'),
      updatedAt: new Date('2026-07-19T13:14:41.355Z'),
    };

    it('should create session and return access and refresh tokens', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);
      passwordHasherServiceMock.verify.mockResolvedValue(true);

      sessionServiceMock.create.mockResolvedValue('session-id');
      tokenServiceMock.createAccessToken.mockResolvedValue('access-token');
      tokenServiceMock.createRefreshToken.mockResolvedValue('refresh-token');

      const result = await service.login(
        '  User@Example.com  ',
        'StrongPassword123!',
      );

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(passwordHasherServiceMock.verify).toHaveBeenCalledWith(
        'hashed-password',
        'StrongPassword123!',
      );

      expect(sessionServiceMock.create).toHaveBeenCalledWith({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(tokenServiceMock.createAccessToken).toHaveBeenCalledWith(
        'user-id',
        'user@example.com',
      );

      expect(tokenServiceMock.createRefreshToken).toHaveBeenCalledWith(
        'user-id',
        'session-id',
      );

      expect(result).toEqual({
        requiresTwoFactor: false,
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
    });

    it('should create 2FA challenge and send OTP when two-factor authentication is enabled', async () => {
      const twoFactorUser: User = {
        ...user,
        twoFactorEnabled: true,
      };

      usersServiceMock.findByEmail.mockResolvedValue(twoFactorUser);
      passwordHasherServiceMock.verify.mockResolvedValue(true);
      otpServiceMock.generate.mockResolvedValue('123456');

      const result = await service.login(
        'user@example.com',
        'StrongPassword123!',
      );

      expect(twoFactorChallengeServiceMock.create).toHaveBeenCalledWith({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'two-factor-auth',
        'challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Код подтверждения входа в Linker',
          text: expect.stringContaining('123456'),
          html: expect.stringContaining('123456'),
        }),
      );

      expect(result).toEqual({
        requiresTwoFactor: true,
        challengeId: 'challenge-id',
      });

      expect(sessionServiceMock.create).not.toHaveBeenCalled();
      expect(tokenServiceMock.createAccessToken).not.toHaveBeenCalled();
      expect(tokenServiceMock.createRefreshToken).not.toHaveBeenCalled();
    });

    it('should propagate UnauthorizedException for invalid credentials', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(null);

      await expect(
        service.login('missing@example.com', 'StrongPassword123!'),
      ).rejects.toThrow(UnauthorizedException);

      expect(sessionServiceMock.create).not.toHaveBeenCalled();
      expect(tokenServiceMock.createAccessToken).not.toHaveBeenCalled();
      expect(tokenServiceMock.createRefreshToken).not.toHaveBeenCalled();
    });
  });

  describe('verifyTwoFactorLogin', () => {
    it('should create session and tokens after successful 2FA verification', async () => {
      otpServiceMock.verify.mockResolvedValue(true);

      const result = await service.verifyTwoFactorLogin(
        'challenge-id',
        '123456',
      );

      expect(twoFactorChallengeServiceMock.get).toHaveBeenCalledWith(
        'challenge-id',
      );

      expect(otpServiceMock.verify).toHaveBeenCalledWith(
        'two-factor-auth',
        'challenge-id',
        '123456',
      );

      expect(sessionServiceMock.create).toHaveBeenCalledWith({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(tokenServiceMock.createAccessToken).toHaveBeenCalledWith(
        'user-id',
        'user@example.com',
      );

      expect(tokenServiceMock.createRefreshToken).toHaveBeenCalledWith(
        'user-id',
        'session-id',
      );

      expect(twoFactorChallengeServiceMock.delete).toHaveBeenCalledWith(
        'challenge-id',
      );

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
    });

    it('should reject expired or missing challenge', async () => {
      twoFactorChallengeServiceMock.get.mockResolvedValue(null);

      await expect(
        service.verifyTwoFactorLogin('challenge-id', '123456'),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpServiceMock.verify).not.toHaveBeenCalled();
      expect(sessionServiceMock.create).not.toHaveBeenCalled();
    });

    it('should reject invalid OTP code', async () => {
      otpServiceMock.verify.mockResolvedValue(false);

      await expect(
        service.verifyTwoFactorLogin('challenge-id', '000000'),
      ).rejects.toThrow(UnauthorizedException);

      expect(sessionServiceMock.create).not.toHaveBeenCalled();
      expect(twoFactorChallengeServiceMock.delete).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('should create a new access token for active session', async () => {
      const result = await service.refresh('refresh-token');

      expect(tokenServiceMock.verifyRefreshToken).toHaveBeenCalledWith(
        'refresh-token',
      );

      expect(sessionServiceMock.get).toHaveBeenCalledWith('session-id');

      expect(tokenServiceMock.createAccessToken).toHaveBeenCalledWith(
        'user-id',
        'user@example.com',
      );

      expect(result).toEqual({
        accessToken: 'access-token',
      });
    });

    it('should throw UnauthorizedException when session does not exist', async () => {
      sessionServiceMock.get.mockResolvedValue(null);

      await expect(service.refresh('refresh-token')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(tokenServiceMock.createAccessToken).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when session user does not match token subject', async () => {
      sessionServiceMock.get.mockResolvedValue({
        userId: 'another-user-id',
        email: 'user@example.com',
      });

      await expect(service.refresh('refresh-token')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(tokenServiceMock.createAccessToken).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('should delete session associated with refresh token', async () => {
      tokenServiceMock.verifyRefreshToken.mockResolvedValue({
        sub: 'user-id',
        sessionId: 'session-id',
        type: 'refresh',
      });

      await service.logout('refresh-token');

      expect(tokenServiceMock.verifyRefreshToken).toHaveBeenCalledWith(
        'refresh-token',
      );

      expect(sessionServiceMock.delete).toHaveBeenCalledWith('session-id');
    });

    it('should not delete session when refresh token is invalid', async () => {
      tokenServiceMock.verifyRefreshToken.mockRejectedValue(
        new Error('Invalid refresh token'),
      );

      await expect(service.logout('invalid-refresh-token')).rejects.toThrow(
        'Invalid refresh token',
      );

      expect(sessionServiceMock.delete).not.toHaveBeenCalled();
    });
  });

  describe('startPasswordReset', () => {
    const user: User = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'hashed-password',
      twoFactorEnabled: false,
      createdAt: new Date('2026-07-19T13:14:41.355Z'),
      updatedAt: new Date('2026-07-19T13:14:41.355Z'),
    };

    it('should generate and send password reset OTP', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);
      otpServiceMock.generate.mockResolvedValue('123456');

      await service.startPasswordReset('  User@Example.com  ');

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'password-reset',
        'user@example.com',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'password-reset',
        'user@example.com',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          text: expect.stringContaining('123456'),
          html: expect.stringContaining('123456'),
        }),
      );
    });

    it('should silently finish when user does not exist', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(null);

      const result = await service.startPasswordReset('missing@example.com');

      expect(result).toBeUndefined();

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();
      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should not generate OTP when cooldown check fails', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);

      otpCooldownServiceMock.assertCanSend.mockRejectedValue(
        new Error('Cooldown active'),
      );

      await expect(
        service.startPasswordReset('user@example.com'),
      ).rejects.toThrow('Cooldown active');

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('verifyPasswordReset', () => {
    const user: User = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'hashed-password',
      twoFactorEnabled: false,
      createdAt: new Date('2026-07-19T13:14:41.355Z'),
      updatedAt: new Date('2026-07-19T13:14:41.355Z'),
    };

    it('should create password reset challenge after valid OTP', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);
      otpServiceMock.verify.mockResolvedValue(true);

      const result = await service.verifyPasswordReset(
        '  User@Example.com  ',
        '123456',
      );

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(otpServiceMock.verify).toHaveBeenCalledWith(
        'password-reset',
        'user@example.com',
        '123456',
      );

      expect(passwordResetChallengeServiceMock.create).toHaveBeenCalledWith({
        userId: 'user-id',
        email: 'user@example.com',
      });

      expect(result).toEqual({
        challengeId: 'password-reset-challenge-id',
      });
    });

    it('should reject password reset when user does not exist', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(null);

      await expect(
        service.verifyPasswordReset('missing@example.com', '123456'),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpServiceMock.verify).not.toHaveBeenCalled();
      expect(passwordResetChallengeServiceMock.create).not.toHaveBeenCalled();
    });

    it('should reject invalid password reset OTP', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(user);
      otpServiceMock.verify.mockResolvedValue(false);

      await expect(
        service.verifyPasswordReset('user@example.com', '000000'),
      ).rejects.toThrow(UnauthorizedException);

      expect(passwordResetChallengeServiceMock.create).not.toHaveBeenCalled();
    });
  });

  describe('completePasswordReset', () => {
    beforeEach(() => {
      passwordResetChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
      });

      passwordHasherServiceMock.hash.mockResolvedValue('new-password-hash');

      usersServiceMock.updatePasswordHash.mockResolvedValue(undefined);

      sessionServiceMock.deleteAllByUserId.mockResolvedValue(undefined);

      passwordResetChallengeServiceMock.delete.mockResolvedValue(undefined);
    });

    it('should hash password, update it and revoke all user sessions', async () => {
      await service.completePasswordReset(
        'password-reset-challenge-id',
        'NewStrongPassword123!',
      );

      expect(passwordResetChallengeServiceMock.get).toHaveBeenCalledWith(
        'password-reset-challenge-id',
      );

      expect(passwordHasherServiceMock.hash).toHaveBeenCalledWith(
        'NewStrongPassword123!',
      );

      expect(usersServiceMock.updatePasswordHash).toHaveBeenCalledWith(
        'user-id',
        'new-password-hash',
      );

      expect(sessionServiceMock.deleteAllByUserId).toHaveBeenCalledWith(
        'user-id',
      );

      expect(passwordResetChallengeServiceMock.delete).toHaveBeenCalledWith(
        'password-reset-challenge-id',
      );
    });

    it('should reject missing or expired password reset challenge', async () => {
      passwordResetChallengeServiceMock.get.mockResolvedValue(null);

      await expect(
        service.completePasswordReset(
          'missing-challenge-id',
          'NewStrongPassword123!',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(passwordHasherServiceMock.hash).not.toHaveBeenCalled();

      expect(usersServiceMock.updatePasswordHash).not.toHaveBeenCalled();

      expect(sessionServiceMock.deleteAllByUserId).not.toHaveBeenCalled();

      expect(passwordResetChallengeServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should not revoke sessions or delete challenge when password update fails', async () => {
      usersServiceMock.updatePasswordHash.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        service.completePasswordReset(
          'password-reset-challenge-id',
          'NewStrongPassword123!',
        ),
      ).rejects.toThrow('Database error');

      expect(sessionServiceMock.deleteAllByUserId).not.toHaveBeenCalled();

      expect(passwordResetChallengeServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should not delete challenge when session revocation fails', async () => {
      sessionServiceMock.deleteAllByUserId.mockRejectedValue(
        new Error('Redis error'),
      );

      await expect(
        service.completePasswordReset(
          'password-reset-challenge-id',
          'NewStrongPassword123!',
        ),
      ).rejects.toThrow('Redis error');

      expect(usersServiceMock.updatePasswordHash).toHaveBeenCalledWith(
        'user-id',
        'new-password-hash',
      );

      expect(passwordResetChallengeServiceMock.delete).not.toHaveBeenCalled();
    });

    it('should delete challenge after successful password reset', async () => {
      await service.completePasswordReset(
        'password-reset-challenge-id',
        'NewStrongPassword123!',
      );

      expect(passwordResetChallengeServiceMock.delete).toHaveBeenCalledTimes(1);

      expect(passwordResetChallengeServiceMock.delete).toHaveBeenCalledWith(
        'password-reset-challenge-id',
      );
    });
  });

  describe('startTwoFactorSettingsChange', () => {
    const disabledTwoFactorUser: User = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'hashed-password',
      twoFactorEnabled: false,
      createdAt: new Date('2026-07-19T13:14:41.355Z'),
      updatedAt: new Date('2026-07-19T13:14:41.355Z'),
    };

    const enabledTwoFactorUser: User = {
      ...disabledTwoFactorUser,
      twoFactorEnabled: true,
    };

    it('should create challenge and send OTP for enabling 2FA', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(disabledTwoFactorUser);

      const result = await service.startTwoFactorSettingsChange(
        'user-id',
        'user@example.com',
        'enable',
      );

      expect(usersServiceMock.findByEmail).toHaveBeenCalledWith(
        'user@example.com',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'two-factor-settings-enable',
        'user-id',
      );

      expect(twoFactorSettingsChallengeServiceMock.create).toHaveBeenCalledWith(
        {
          userId: 'user-id',
          email: 'user@example.com',
          action: 'enable',
        },
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'two-factor-settings',
        'two-factor-settings-challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          text: expect.stringContaining('123456'),
          html: expect.stringContaining('123456'),
        }),
      );

      expect(result).toEqual({
        challengeId: 'two-factor-settings-challenge-id',
      });
    });

    it('should create challenge and send OTP for disabling 2FA', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(enabledTwoFactorUser);

      const result = await service.startTwoFactorSettingsChange(
        'user-id',
        'user@example.com',
        'disable',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'two-factor-settings-disable',
        'user-id',
      );

      expect(twoFactorSettingsChallengeServiceMock.create).toHaveBeenCalledWith(
        {
          userId: 'user-id',
          email: 'user@example.com',
          action: 'disable',
        },
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'two-factor-settings',
        'two-factor-settings-challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          text: expect.stringContaining('123456'),
          html: expect.stringContaining('123456'),
        }),
      );

      expect(result).toEqual({
        challengeId: 'two-factor-settings-challenge-id',
      });
    });

    it('should reject request when user does not exist', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(null);

      await expect(
        service.startTwoFactorSettingsChange(
          'user-id',
          'missing@example.com',
          'enable',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.create,
      ).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should reject request when authenticated user id does not match found user', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(disabledTwoFactorUser);

      await expect(
        service.startTwoFactorSettingsChange(
          'another-user-id',
          'user@example.com',
          'enable',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.create,
      ).not.toHaveBeenCalled();
    });

    it('should reject enabling when 2FA is already enabled', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(enabledTwoFactorUser);

      await expect(
        service.startTwoFactorSettingsChange(
          'user-id',
          'user@example.com',
          'enable',
        ),
      ).rejects.toThrow(ConflictException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.create,
      ).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should reject disabling when 2FA is already disabled', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(disabledTwoFactorUser);

      await expect(
        service.startTwoFactorSettingsChange(
          'user-id',
          'user@example.com',
          'disable',
        ),
      ).rejects.toThrow(ConflictException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.create,
      ).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should not create challenge when cooldown check fails', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(disabledTwoFactorUser);

      otpCooldownServiceMock.assertCanSend.mockRejectedValue(
        new Error('Cooldown active'),
      );

      await expect(
        service.startTwoFactorSettingsChange(
          'user-id',
          'user@example.com',
          'enable',
        ),
      ).rejects.toThrow('Cooldown active');

      expect(
        twoFactorSettingsChallengeServiceMock.create,
      ).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should delete challenge when sending email fails', async () => {
      usersServiceMock.findByEmail.mockResolvedValue(disabledTwoFactorUser);

      mailServiceMock.sendMail.mockRejectedValue(
        new Error('Mail service error'),
      );

      await expect(
        service.startTwoFactorSettingsChange(
          'user-id',
          'user@example.com',
          'enable',
        ),
      ).rejects.toThrow('Mail service error');

      expect(twoFactorSettingsChallengeServiceMock.delete).toHaveBeenCalledWith(
        'two-factor-settings-challenge-id',
      );
    });
  });

  describe('confirmTwoFactorSettingsChange', () => {
    it('should enable 2FA after successful OTP verification', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      });

      otpServiceMock.verify.mockResolvedValue(true);

      await service.confirmTwoFactorSettingsChange(
        'user-id',
        'two-factor-settings-challenge-id',
        '123456',
      );

      expect(twoFactorSettingsChallengeServiceMock.get).toHaveBeenCalledWith(
        'two-factor-settings-challenge-id',
      );

      expect(otpServiceMock.verify).toHaveBeenCalledWith(
        'two-factor-settings',
        'two-factor-settings-challenge-id',
        '123456',
      );

      expect(usersServiceMock.updateTwoFactorEnabled).toHaveBeenCalledWith(
        'user-id',
        true,
      );

      expect(sessionServiceMock.deleteAllByUserId).not.toHaveBeenCalled();

      expect(twoFactorSettingsChallengeServiceMock.delete).toHaveBeenCalledWith(
        'two-factor-settings-challenge-id',
      );
    });

    it('should disable 2FA and revoke all user sessions', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'disable',
      });

      otpServiceMock.verify.mockResolvedValue(true);

      await service.confirmTwoFactorSettingsChange(
        'user-id',
        'two-factor-settings-challenge-id',
        '123456',
      );

      expect(usersServiceMock.updateTwoFactorEnabled).toHaveBeenCalledWith(
        'user-id',
        false,
      );

      expect(sessionServiceMock.deleteAllByUserId).toHaveBeenCalledWith(
        'user-id',
      );

      expect(twoFactorSettingsChallengeServiceMock.delete).toHaveBeenCalledWith(
        'two-factor-settings-challenge-id',
      );
    });

    it('should reject missing or expired challenge', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue(null);

      await expect(
        service.confirmTwoFactorSettingsChange(
          'user-id',
          'missing-challenge-id',
          '123456',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpServiceMock.verify).not.toHaveBeenCalled();

      expect(usersServiceMock.updateTwoFactorEnabled).not.toHaveBeenCalled();

      expect(sessionServiceMock.deleteAllByUserId).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.delete,
      ).not.toHaveBeenCalled();
    });

    it('should reject challenge belonging to another user', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'another-user-id',
        email: 'another@example.com',
        action: 'enable',
      });

      await expect(
        service.confirmTwoFactorSettingsChange(
          'user-id',
          'two-factor-settings-challenge-id',
          '123456',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpServiceMock.verify).not.toHaveBeenCalled();

      expect(usersServiceMock.updateTwoFactorEnabled).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.delete,
      ).not.toHaveBeenCalled();
    });

    it('should reject invalid OTP code', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      });

      otpServiceMock.verify.mockResolvedValue(false);

      await expect(
        service.confirmTwoFactorSettingsChange(
          'user-id',
          'two-factor-settings-challenge-id',
          '000000',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(usersServiceMock.updateTwoFactorEnabled).not.toHaveBeenCalled();

      expect(sessionServiceMock.deleteAllByUserId).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.delete,
      ).not.toHaveBeenCalled();
    });

    it('should not delete challenge when updating 2FA status fails', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      });

      usersServiceMock.updateTwoFactorEnabled.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        service.confirmTwoFactorSettingsChange(
          'user-id',
          'two-factor-settings-challenge-id',
          '123456',
        ),
      ).rejects.toThrow('Database error');

      expect(sessionServiceMock.deleteAllByUserId).not.toHaveBeenCalled();

      expect(
        twoFactorSettingsChallengeServiceMock.delete,
      ).not.toHaveBeenCalled();
    });

    it('should not delete challenge when session revocation fails', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'disable',
      });

      sessionServiceMock.deleteAllByUserId.mockRejectedValue(
        new Error('Redis error'),
      );

      await expect(
        service.confirmTwoFactorSettingsChange(
          'user-id',
          'two-factor-settings-challenge-id',
          '123456',
        ),
      ).rejects.toThrow('Redis error');

      expect(usersServiceMock.updateTwoFactorEnabled).toHaveBeenCalledWith(
        'user-id',
        false,
      );

      expect(
        twoFactorSettingsChallengeServiceMock.delete,
      ).not.toHaveBeenCalled();
    });
  });

  describe('resendTwoFactorLoginOtp', () => {
    it('should generate and send a new 2FA login OTP', async () => {
      twoFactorChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
      });

      otpServiceMock.generate.mockResolvedValue('654321');

      await service.resendTwoFactorLoginOtp('challenge-id');

      expect(twoFactorChallengeServiceMock.get).toHaveBeenCalledWith(
        'challenge-id',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'two-factor-auth',
        'user-id',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'two-factor-auth',
        'challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          text: expect.stringContaining('654321'),
          html: expect.stringContaining('654321'),
        }),
      );
    });

    it('should reject missing or expired login challenge', async () => {
      twoFactorChallengeServiceMock.get.mockResolvedValue(null);

      await expect(
        service.resendTwoFactorLoginOtp('missing-challenge-id'),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should not generate OTP when cooldown check fails', async () => {
      twoFactorChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
      });

      otpCooldownServiceMock.assertCanSend.mockRejectedValue(
        new Error('Cooldown active'),
      );

      await expect(
        service.resendTwoFactorLoginOtp('challenge-id'),
      ).rejects.toThrow('Cooldown active');

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('resendTwoFactorSettingsOtp', () => {
    it('should resend OTP for enabling 2FA', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      });

      otpServiceMock.generate.mockResolvedValue('654321');

      await service.resendTwoFactorSettingsOtp(
        'user-id',
        'two-factor-settings-challenge-id',
      );

      expect(twoFactorSettingsChallengeServiceMock.get).toHaveBeenCalledWith(
        'two-factor-settings-challenge-id',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'two-factor-settings-enable',
        'user-id',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'two-factor-settings',
        'two-factor-settings-challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          text: expect.stringContaining('654321'),
          html: expect.stringContaining('654321'),
        }),
      );
    });

    it('should resend OTP for disabling 2FA', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'disable',
      });

      await service.resendTwoFactorSettingsOtp(
        'user-id',
        'two-factor-settings-challenge-id',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'two-factor-settings-disable',
        'user-id',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'two-factor-settings',
        'two-factor-settings-challenge-id',
      );
    });

    it('should reject missing or expired settings challenge', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue(null);

      await expect(
        service.resendTwoFactorSettingsOtp('user-id', 'missing-challenge-id'),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });

    it('should reject challenge belonging to another user', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'another-user-id',
        email: 'another@example.com',
        action: 'enable',
      });

      await expect(
        service.resendTwoFactorSettingsOtp(
          'user-id',
          'two-factor-settings-challenge-id',
        ),
      ).rejects.toThrow(UnauthorizedException);

      expect(otpCooldownServiceMock.assertCanSend).not.toHaveBeenCalled();

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
    });

    it('should not generate OTP when cooldown check fails', async () => {
      twoFactorSettingsChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        email: 'user@example.com',
        action: 'enable',
      });

      otpCooldownServiceMock.assertCanSend.mockRejectedValue(
        new Error('Cooldown active'),
      );

      await expect(
        service.resendTwoFactorSettingsOtp(
          'user-id',
          'two-factor-settings-challenge-id',
        ),
      ).rejects.toThrow('Cooldown active');

      expect(otpServiceMock.generate).not.toHaveBeenCalled();
      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('verifyCurrentEmailChange', () => {
    it('should verify current email and send OTP to new email', async () => {
      emailChangeChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        currentEmail: 'current@example.com',
        newEmail: 'new@example.com',
        step: 'verify-current-email',
      });

      otpServiceMock.verify.mockResolvedValue(true);
      usersServiceMock.findByEmail.mockResolvedValue(null);

      const result = await service.verifyCurrentEmailChange(
        'user-id',
        'challenge-id',
        '123456',
      );

      expect(otpServiceMock.verify).toHaveBeenCalledWith(
        'email-change',
        'challenge-id',
        '123456',
      );

      expect(emailChangeChallengeServiceMock.update).toHaveBeenCalledWith(
        'challenge-id',
        {
          userId: 'user-id',
          currentEmail: 'current@example.com',
          newEmail: 'new@example.com',
          step: 'verify-new-email',
        },
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'email-change',
        'challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'new@example.com',
        }),
      );

      expect(result).toEqual({
        challengeId: 'challenge-id',
        step: 'verify-new-email',
      });
    });
  });

  describe('confirmEmailChange', () => {
    it('should update email and revoke all sessions', async () => {
      emailChangeChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        currentEmail: 'current@example.com',
        newEmail: 'new@example.com',
        step: 'verify-new-email',
      });

      otpServiceMock.verify.mockResolvedValue(true);

      usersServiceMock.findById.mockResolvedValue({
        id: 'user-id',
        email: 'current@example.com',
        passwordHash: 'password-hash',
        twoFactorEnabled: false,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      usersServiceMock.findByEmail.mockResolvedValue(null);

      await service.confirmEmailChange('user-id', 'challenge-id', '123456');

      expect(otpServiceMock.verify).toHaveBeenCalledWith(
        'email-change',
        'challenge-id',
        '123456',
      );

      expect(usersServiceMock.updateEmail).toHaveBeenCalledWith(
        'user-id',
        'new@example.com',
      );

      expect(sessionServiceMock.deleteAllByUserId).toHaveBeenCalledWith(
        'user-id',
      );

      expect(emailChangeChallengeServiceMock.delete).toHaveBeenCalledWith(
        'challenge-id',
      );
    });

    it('should reject confirmation before new email verification step', async () => {
      emailChangeChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        currentEmail: 'current@example.com',
        newEmail: 'new@example.com',
        step: 'verify-current-email',
      });

      await expect(
        service.confirmEmailChange('user-id', 'challenge-id', '123456'),
      ).rejects.toThrow('Email change challenge is invalid or expired');

      expect(usersServiceMock.updateEmail).not.toHaveBeenCalled();
    });
  });

  describe('resendEmailChangeOtp', () => {
    it('should resend OTP to current email', async () => {
      emailChangeChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        currentEmail: 'current@example.com',
        newEmail: 'new@example.com',
        step: 'verify-current-email',
      });

      otpServiceMock.generate.mockResolvedValue('123456');

      const result = await service.resendEmailChangeOtp(
        'user-id',
        'challenge-id',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'email-change',
        'user-id',
      );

      expect(otpServiceMock.generate).toHaveBeenCalledWith(
        'email-change',
        'challenge-id',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'current@example.com',
        }),
      );

      expect(result).toEqual({
        challengeId: 'challenge-id',
        step: 'verify-current-email',
      });
    });

    it('should resend OTP to new email', async () => {
      emailChangeChallengeServiceMock.get.mockResolvedValue({
        userId: 'user-id',
        currentEmail: 'current@example.com',
        newEmail: 'new@example.com',
        step: 'verify-new-email',
      });

      otpServiceMock.generate.mockResolvedValue('654321');

      const result = await service.resendEmailChangeOtp(
        'user-id',
        'challenge-id',
      );

      expect(otpCooldownServiceMock.assertCanSend).toHaveBeenCalledWith(
        'email-change',
        'new@example.com',
      );

      expect(mailServiceMock.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'new@example.com',
        }),
      );

      expect(result).toEqual({
        challengeId: 'challenge-id',
        step: 'verify-new-email',
      });
    });

    it('should reject challenge owned by another user', async () => {
      emailChangeChallengeServiceMock.get.mockResolvedValue({
        userId: 'another-user-id',
        currentEmail: 'current@example.com',
        newEmail: 'new@example.com',
        step: 'verify-new-email',
      });

      await expect(
        service.resendEmailChangeOtp('user-id', 'challenge-id'),
      ).rejects.toThrow('Email change challenge is invalid or expired');

      expect(mailServiceMock.sendMail).not.toHaveBeenCalled();
    });
  });
});
