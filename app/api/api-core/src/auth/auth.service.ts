import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { MailService } from '../mail/mail.service';
import { registrationOtpTemplate } from '../mail/templates/registration-otp.template';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { OtpCooldownService } from './otp/otp-cooldown.service';
import { OtpService } from './otp/otp.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { PendingRegistrationService } from './registration/pending-registration.service';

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

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasherService: PasswordHasherService,
    private readonly pendingRegistrationService: PendingRegistrationService,
    private readonly otpService: OtpService,
    private readonly otpCooldownService: OtpCooldownService,
    private readonly mailService: MailService,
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

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
