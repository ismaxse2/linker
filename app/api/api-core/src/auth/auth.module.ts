import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OtpService } from './otp/otp.service';
import { PasswordHasherService } from './password/password-hasher.service';
import { PendingRegistrationService } from './registration/pending-registration.service';
import { OtpCooldownService } from './otp/otp-cooldown.service';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TokenService } from './token/token.service';
import { JwtStrategy } from './jwt/jwt.strategy';
import { SessionService } from './session/session.service';
import { TwoFactorChallengeService } from './two-factor/two-factor-challenge.service';
import { PasswordResetChallengeService } from './password-reset/password-reset-challenge.service';
import { CsrfService } from './csrf/csrf.service';
import { TwoFactorSettingsChallengeService } from './two-factor/two-factor-settings-challenge.service';
import { EmailChangeChallengeService } from './email-change/email-change-challenge.service';

@Module({
  imports: [UsersModule, MailModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
    OtpCooldownService,
    PasswordHasherService,
    PendingRegistrationService,
    TokenService,
    JwtStrategy,
    SessionService,
    TwoFactorChallengeService,
    PasswordResetChallengeService,
    CsrfService,
    TwoFactorSettingsChallengeService,
    EmailChangeChallengeService,
  ],
  exports: [OtpService, PasswordHasherService],
})
export class AuthModule {}
