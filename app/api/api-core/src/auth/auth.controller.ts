import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import express from 'express';
import * as jwtStrategy from './jwt/jwt.strategy';
import { JwtAuthGuard } from './jwt/jwt-auth.guard';
import { AuthService } from './auth.service';
import { CsrfService } from './csrf/csrf.service';
import { StartRegistrationDto } from './dto/start-registration.dto';
import { VerifyRegistrationDto } from './dto/verify-registration.dto';
import { ResendRegistrationOtpDto } from './dto/resend-registration-otp.dto';
import { VerifyTwoFactorLoginDto } from './dto/verify-two-factor-login.dto';
import { StartPasswordResetDto } from './dto/start-password-reset.dto';
import { VerifyPasswordResetDto } from './dto/verify-password-reset.dto';
import { CompletePasswordResetDto } from './dto/complete-password-reset.dto';
import { ConfirmTwoFactorSettingsDto } from './dto/confirm-two-factor-settings.dto';
import { ResendTwoFactorOtpDto } from './dto/resend-two-factor-otp.dto';
import { StartEmailChangeDto } from './dto/start-email-change.dto';
import { VerifyCurrentEmailChangeDto } from './dto/verify-current-email-change.dto';
import { ConfirmEmailChangeDto } from './dto/confirm-email-change.dto';
import { ResendEmailChangeOtpDto } from './dto/resend-email-change-otp.dto';
import { LoginDto } from './dto/login.dto';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

type AuthenticatedRequest = express.Request & {
  user: jwtStrategy.AuthenticatedUser;
};

type RequestWithAuthCookies = Request & {
  cookies?: {
    refreshToken?: string;
    csrfToken?: string;
  };
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly csrfService: CsrfService,
  ) {}

  @Post('register/start')
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async startRegistration(@Body() dto: StartRegistrationDto): Promise<void> {
    await this.authService.startRegistration(dto);
  }

  @Post('register/verify')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  @HttpCode(HttpStatus.CREATED)
  async verifyRegistration(@Body() dto: VerifyRegistrationDto) {
    const user = await this.authService.verifyRegistration(dto);

    return {
      id: user.id,
      email: user.email,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
    };
  }

  @Post('register/resend')
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async resendRegistrationOtp(
    @Body() dto: ResendRegistrationOtpDto,
  ): Promise<void> {
    await this.authService.resendRegistrationOtp(dto);
  }

  @Post('login')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60_000,
    },
  })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<
    | {
        requiresTwoFactor: false;
        accessToken: string;
      }
    | {
        requiresTwoFactor: true;
        challengeId: string;
      }
  > {
    const result = await this.authService.login(dto.email, dto.password);

    if (result.requiresTwoFactor) {
      return result;
    }

    this.setAuthCookies(response, result.refreshToken);

    return {
      requiresTwoFactor: false,
      accessToken: result.accessToken,
    };
  }

  @Post('login/2fa/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async verifyTwoFactorLogin(
    @Body() dto: VerifyTwoFactorLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ accessToken: string }> {
    const result = await this.authService.verifyTwoFactorLogin(
      dto.challengeId,
      dto.code,
    );

    this.setAuthCookies(response, result.refreshToken);

    return {
      accessToken: result.accessToken,
    };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getCurrentUser(
    @Req() request: AuthenticatedRequest,
  ): jwtStrategy.AuthenticatedUser {
    return request.user;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async refresh(
    @Req() request: RequestWithAuthCookies,
  ): Promise<{ accessToken: string }> {
    this.assertValidCsrfToken(request);

    const refreshToken = request.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    return this.authService.refresh(refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: RequestWithAuthCookies,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.assertValidCsrfToken(request);

    const refreshToken = request.cookies?.refreshToken;

    if (refreshToken) {
      await this.authService.logout(refreshToken);
    }

    response.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
    });

    response.clearCookie('csrfToken', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
    });
  }

  @Post('password-reset/start')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async startPasswordReset(@Body() dto: StartPasswordResetDto): Promise<void> {
    await this.authService.startPasswordReset(dto.email);
  }

  @Post('password-reset/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async verifyPasswordReset(
    @Body() dto: VerifyPasswordResetDto,
  ): Promise<{ challengeId: string }> {
    return this.authService.verifyPasswordReset(dto.email, dto.code);
  }

  @Post('password-reset/complete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 5,
      ttl: 60_000,
    },
  })
  async completePasswordReset(
    @Body() dto: CompletePasswordResetDto,
  ): Promise<void> {
    await this.authService.completePasswordReset(dto.challengeId, dto.password);
  }

  @Post('password-reset/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async resendPasswordResetOtp(
    @Body() dto: StartPasswordResetDto,
  ): Promise<void> {
    await this.authService.startPasswordReset(dto.email);
  }

  @Post('2fa/enable/start')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async startTwoFactorEnable(
    @Req() request: AuthenticatedRequest,
  ): Promise<{ challengeId: string }> {
    return this.authService.startTwoFactorSettingsChange(
      request.user.id,
      request.user.email,
      'enable',
    );
  }

  @Post('2fa/enable/confirm')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async confirmTwoFactorEnable(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ConfirmTwoFactorSettingsDto,
  ): Promise<void> {
    await this.authService.confirmTwoFactorSettingsChange(
      request.user.id,
      dto.challengeId,
      dto.code,
    );
  }

  @Post('2fa/disable/start')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async startTwoFactorDisable(
    @Req() request: AuthenticatedRequest,
  ): Promise<{ challengeId: string }> {
    return this.authService.startTwoFactorSettingsChange(
      request.user.id,
      request.user.email,
      'disable',
    );
  }

  @Post('2fa/disable/confirm')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async confirmTwoFactorDisable(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ConfirmTwoFactorSettingsDto,
  ): Promise<void> {
    await this.authService.confirmTwoFactorSettingsChange(
      request.user.id,
      dto.challengeId,
      dto.code,
    );
  }

  @Post('login/2fa/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async resendTwoFactorLoginOtp(
    @Body() dto: ResendTwoFactorOtpDto,
  ): Promise<void> {
    await this.authService.resendTwoFactorLoginOtp(dto.challengeId);
  }

  @Post('2fa/settings/resend')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async resendTwoFactorSettingsOtp(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ResendTwoFactorOtpDto,
  ): Promise<void> {
    await this.authService.resendTwoFactorSettingsOtp(
      request.user.id,
      dto.challengeId,
    );
  }

  @Post('email-change/start')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async startEmailChange(
    @Req() request: AuthenticatedRequest,
    @Body() dto: StartEmailChangeDto,
  ): Promise<{
    challengeId: string;
    step: 'verify-current-email' | 'verify-new-email';
  }> {
    return this.authService.startEmailChange(
      request.user.id,
      dto.newEmail,
      dto.currentPassword,
    );
  }

  @Post('email-change/verify-current')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async verifyCurrentEmailChange(
    @Req() request: AuthenticatedRequest,
    @Body() dto: VerifyCurrentEmailChangeDto,
  ): Promise<{
    challengeId: string;
    step: 'verify-new-email';
  }> {
    return this.authService.verifyCurrentEmailChange(
      request.user.id,
      dto.challengeId,
      dto.code,
    );
  }

  @Post('email-change/confirm')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 10,
      ttl: 60_000,
    },
  })
  async confirmEmailChange(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ConfirmEmailChangeDto,
  ): Promise<void> {
    await this.authService.confirmEmailChange(
      request.user.id,
      dto.challengeId,
      dto.code,
    );
  }

  @Post('email-change/resend')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  async resendEmailChangeOtp(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ResendEmailChangeOtpDto,
  ): Promise<{
    challengeId: string;
    step: 'verify-current-email' | 'verify-new-email';
  }> {
    return this.authService.resendEmailChangeOtp(
      request.user.id,
      dto.challengeId,
    );
  }

  private setAuthCookies(response: Response, refreshToken: string): void {
    const csrfToken = this.csrfService.generateToken();

    response.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    response.cookie('csrfToken', csrfToken, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }

  private assertValidCsrfToken(request: RequestWithAuthCookies): void {
    const cookieToken = request.cookies?.csrfToken;

    const headerValue = request.headers['x-csrf-token'];

    const headerToken =
      typeof headerValue === 'string' ? headerValue : undefined;

    const isValid = this.csrfService.validateToken(cookieToken, headerToken);

    if (!isValid) {
      throw new ForbiddenException('Invalid CSRF token');
    }
  }
}
