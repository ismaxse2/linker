import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { MailService } from '../mail/mail.service';
import { registrationOtpTemplate } from '../mail/templates/registration-otp.template';
import { createTwoFactorLoginOtpTemplate } from '../mail/templates/two-factor-login-otp.template';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { OtpCooldownService } from './otp/otp-cooldown.service';
import { OtpService } from './otp/otp.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { PendingRegistrationService } from './registration/pending-registration.service';
import { TokenService } from './token/token.service';
import { SessionService } from './session/session.service';
import { TwoFactorChallengeService } from './two-factor/two-factor-challenge.service';
import { passwordResetOtpTemplate } from '../mail/templates/password-reset-otp.template';
import { PasswordResetChallengeService } from './password-reset/password-reset-challenge.service';
import { createTwoFactorSettingsOtpTemplate } from '../mail/templates/two-factor-settings-otp.template';
import {
  TwoFactorSettingsAction,
  TwoFactorSettingsChallengeService,
} from './two-factor/two-factor-settings-challenge.service';

const OTP_EXPIRES_IN_MINUTES = 10;

type StartRegistrationData = {
  email: string;
  password: string;
};

type VerifyRegistrationData = {
  email: string;
  code: string;
};

type ResendRegistrationOtpData = {
  email: string;
};

type ValidateCredentialsResult = {
  user: User;
  requiresTwoFactor: boolean;
};

type RefreshResult = {
  accessToken: string;
};

type LoginResult =
  | {
      requiresTwoFactor: false;
      accessToken: string;
      refreshToken: string;
    }
  | {
      requiresTwoFactor: true;
      challengeId: string;
    };

type CompleteLoginResult = {
  accessToken: string;
  refreshToken: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasherService: PasswordHasherService,
    private readonly pendingRegistrationService: PendingRegistrationService,
    private readonly otpService: OtpService,
    private readonly otpCooldownService: OtpCooldownService,
    private readonly mailService: MailService,
    private readonly passwordResetChallengeService: PasswordResetChallengeService,
    private readonly twoFactorChallengeService: TwoFactorChallengeService,
    private readonly twoFactorSettingsChallengeService: TwoFactorSettingsChallengeService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService,
  ) {}

  async startRegistration(data: StartRegistrationData): Promise<void> {
    const email = this.normalizeEmail(data.email);

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser !== null) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await this.passwordHasherService.hash(data.password);

    await this.pendingRegistrationService.save({
      email,
      passwordHash,
    });

    await this.otpCooldownService.assertCanSend('registration', email);

    const code = await this.otpService.generate('registration', email);

    const content = registrationOtpTemplate({
      code,
      expiresInMinutes: OTP_EXPIRES_IN_MINUTES,
    });

    await this.mailService.sendMail({
      to: email,
      ...content,
    });
  }

  async verifyRegistration(data: VerifyRegistrationData): Promise<User> {
    const email = this.normalizeEmail(data.email);

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser !== null) {
      throw new ConflictException('User with this email already exists');
    }

    const pendingRegistration =
      await this.pendingRegistrationService.get(email);

    if (pendingRegistration === null) {
      throw new UnauthorizedException('Registration session has expired');
    }

    const isCodeValid = await this.otpService.verify(
      'registration',
      email,
      data.code,
    );

    if (!isCodeValid) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    const user = await this.usersService.create({
      email: pendingRegistration.email,
      passwordHash: pendingRegistration.passwordHash,
    });

    await this.pendingRegistrationService.delete(email);

    return user;
  }

  async resendRegistrationOtp(data: ResendRegistrationOtpData): Promise<void> {
    const email = this.normalizeEmail(data.email);

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser !== null) {
      throw new ConflictException('User with this email already exists');
    }

    const pendingRegistration =
      await this.pendingRegistrationService.get(email);

    if (pendingRegistration === null) {
      throw new UnauthorizedException('Registration session has expired');
    }

    await this.otpCooldownService.assertCanSend('registration', email);

    const code = await this.otpService.generate('registration', email);

    const content = registrationOtpTemplate({
      code,
      expiresInMinutes: OTP_EXPIRES_IN_MINUTES,
    });

    await this.mailService.sendMail({
      to: email,
      ...content,
    });
  }

  async validateCredentials(
    emailValue: string,
    password: string,
  ): Promise<ValidateCredentialsResult> {
    const email = this.normalizeEmail(emailValue);

    const user = await this.usersService.findByEmail(email);

    if (user === null) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordIsValid = await this.passwordHasherService.verify(
      user.passwordHash,
      password,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      user,
      requiresTwoFactor: user.twoFactorEnabled,
    };
  }

  async login(email: string, password: string): Promise<LoginResult> {
    const { user, requiresTwoFactor } = await this.validateCredentials(
      email,
      password,
    );

    if (requiresTwoFactor) {
      await this.otpCooldownService.assertCanSend('two-factor-auth', user.id);

      const challengeId = await this.twoFactorChallengeService.create({
        userId: user.id,
        email: user.email,
      });

      const code = await this.otpService.generate(
        'two-factor-auth',
        challengeId,
      );

      const template = createTwoFactorLoginOtpTemplate({
        code,
        expiresInMinutes: OTP_EXPIRES_IN_MINUTES,
      });

      try {
        await this.mailService.sendMail({
          to: user.email,
          ...template,
        });
      } catch (error: unknown) {
        await this.twoFactorChallengeService.delete(challengeId);

        throw error;
      }

      return {
        requiresTwoFactor: true,
        challengeId,
      };
    }

    const sessionId = await this.sessionService.create({
      userId: user.id,
      email: user.email,
    });

    const [accessToken, refreshToken] = await Promise.all([
      this.tokenService.createAccessToken(user.id, user.email),
      this.tokenService.createRefreshToken(user.id, sessionId),
    ]);

    return {
      requiresTwoFactor: false,
      accessToken,
      refreshToken,
    };
  }

  async verifyTwoFactorLogin(
    challengeId: string,
    code: string,
  ): Promise<CompleteLoginResult> {
    const challenge = await this.twoFactorChallengeService.get(challengeId);

    if (challenge === null) {
      throw new UnauthorizedException(
        'Two-factor authentication challenge is invalid or expired',
      );
    }

    const isValidCode = await this.otpService.verify(
      'two-factor-auth',
      challengeId,
      code,
    );

    if (!isValidCode) {
      throw new UnauthorizedException('Invalid two-factor authentication code');
    }

    const sessionId = await this.sessionService.create({
      userId: challenge.userId,
      email: challenge.email,
    });

    const [accessToken, refreshToken] = await Promise.all([
      this.tokenService.createAccessToken(challenge.userId, challenge.email),
      this.tokenService.createRefreshToken(challenge.userId, sessionId),
    ]);

    await this.twoFactorChallengeService.delete(challengeId);

    return {
      accessToken,
      refreshToken,
    };
  }

  async refresh(refreshToken: string): Promise<RefreshResult> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);

    const session = await this.sessionService.get(payload.sessionId);

    if (session === null || session.userId !== payload.sub) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const accessToken = await this.tokenService.createAccessToken(
      session.userId,
      session.email,
    );

    return {
      accessToken,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);

    await this.sessionService.delete(payload.sessionId);
  }

  async startPasswordReset(email: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.usersService.findByEmail(normalizedEmail);

    if (user === null) {
      return;
    }

    await this.otpCooldownService.assertCanSend(
      'password-reset',
      normalizedEmail,
    );

    const code = await this.otpService.generate(
      'password-reset',
      normalizedEmail,
    );

    const template = passwordResetOtpTemplate({
      code,
      expiresInMinutes: 10,
    });

    await this.mailService.sendMail({
      to: user.email,
      ...template,
    });
  }

  async verifyPasswordReset(
    email: string,
    code: string,
  ): Promise<{ challengeId: string }> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.usersService.findByEmail(normalizedEmail);

    if (user === null) {
      throw new UnauthorizedException('Invalid or expired password reset code');
    }

    const isValidCode = await this.otpService.verify(
      'password-reset',
      normalizedEmail,
      code,
    );

    if (!isValidCode) {
      throw new UnauthorizedException('Invalid or expired password reset code');
    }

    const challengeId = await this.passwordResetChallengeService.create({
      userId: user.id,
      email: user.email,
    });

    return {
      challengeId,
    };
  }

  async completePasswordReset(
    challengeId: string,
    password: string,
  ): Promise<void> {
    const challenge = await this.passwordResetChallengeService.get(challengeId);

    if (challenge === null) {
      throw new UnauthorizedException(
        'Password reset challenge is invalid or expired',
      );
    }

    const passwordHash = await this.passwordHasherService.hash(password);

    await this.usersService.updatePasswordHash(challenge.userId, passwordHash);

    await this.sessionService.deleteAllByUserId(challenge.userId);

    await this.passwordResetChallengeService.delete(challengeId);
  }

  async startTwoFactorSettingsChange(
    userId: string,
    email: string,
    action: TwoFactorSettingsAction,
  ): Promise<{ challengeId: string }> {
    const user = await this.usersService.findByEmail(email);

    if (user === null || user.id !== userId) {
      throw new UnauthorizedException('User is not available');
    }

    if (action === 'enable' && user.twoFactorEnabled) {
      throw new ConflictException(
        'Two-factor authentication is already enabled',
      );
    }

    if (action === 'disable' && !user.twoFactorEnabled) {
      throw new ConflictException(
        'Two-factor authentication is already disabled',
      );
    }

    await this.otpCooldownService.assertCanSend(
      `two-factor-settings-${action}`,
      user.id,
    );

    const challengeId = await this.twoFactorSettingsChallengeService.create({
      userId: user.id,
      email: user.email,
      action,
    });

    const code = await this.otpService.generate(
      'two-factor-settings',
      challengeId,
    );

    const template = createTwoFactorSettingsOtpTemplate({
      code,
      expiresInMinutes: OTP_EXPIRES_IN_MINUTES,
      action,
    });

    try {
      await this.mailService.sendMail({
        to: user.email,
        ...template,
      });
    } catch (error: unknown) {
      await this.twoFactorSettingsChallengeService.delete(challengeId);

      throw error;
    }

    return {
      challengeId,
    };
  }

  async confirmTwoFactorSettingsChange(
    authenticatedUserId: string,
    challengeId: string,
    code: string,
  ): Promise<void> {
    const challenge =
      await this.twoFactorSettingsChallengeService.get(challengeId);

    if (challenge === null || challenge.userId !== authenticatedUserId) {
      throw new UnauthorizedException(
        'Two-factor settings challenge is invalid or expired',
      );
    }

    const isCodeValid = await this.otpService.verify(
      'two-factor-settings',
      challengeId,
      code,
    );

    if (!isCodeValid) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    const enabled = challenge.action === 'enable';

    await this.usersService.updateTwoFactorEnabled(challenge.userId, enabled);

    if (challenge.action === 'disable') {
      await this.sessionService.deleteAllByUserId(challenge.userId);
    }

    await this.twoFactorSettingsChallengeService.delete(challengeId);
  }

  async resendTwoFactorLoginOtp(challengeId: string): Promise<void> {
    const challenge = await this.twoFactorChallengeService.get(challengeId);

    if (challenge === null) {
      throw new UnauthorizedException(
        'Two-factor authentication challenge is invalid or expired',
      );
    }

    await this.otpCooldownService.assertCanSend(
      'two-factor-auth',
      challenge.userId,
    );

    const code = await this.otpService.generate('two-factor-auth', challengeId);

    const template = createTwoFactorLoginOtpTemplate({
      code,
      expiresInMinutes: OTP_EXPIRES_IN_MINUTES,
    });

    await this.mailService.sendMail({
      to: challenge.email,
      ...template,
    });
  }

  async resendTwoFactorSettingsOtp(
    authenticatedUserId: string,
    challengeId: string,
  ): Promise<void> {
    const challenge =
      await this.twoFactorSettingsChallengeService.get(challengeId);

    if (challenge === null || challenge.userId !== authenticatedUserId) {
      throw new UnauthorizedException(
        'Two-factor settings challenge is invalid or expired',
      );
    }

    await this.otpCooldownService.assertCanSend(
      `two-factor-settings-${challenge.action}`,
      challenge.userId,
    );

    const code = await this.otpService.generate(
      'two-factor-settings',
      challengeId,
    );

    const template = createTwoFactorSettingsOtpTemplate({
      code,
      expiresInMinutes: OTP_EXPIRES_IN_MINUTES,
      action: challenge.action,
    });

    await this.mailService.sendMail({
      to: challenge.email,
      ...template,
    });
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
