import { Module } from '@nestjs/common';

import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OtpService } from './otp/otp.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { PendingRegistrationService } from './registration/pending-registration.service';
import { OtpCooldownService } from './otp/otp-cooldown.service';

@Module({
  imports: [UsersModule, MailModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
    OtpCooldownService,
    PasswordHasherService,
    PendingRegistrationService,
  ],
  exports: [OtpService, PasswordHasherService],
})
export class AuthModule {}
