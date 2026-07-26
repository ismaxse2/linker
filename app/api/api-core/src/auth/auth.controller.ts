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
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import express from 'express';
import type { Request, Response } from 'express';

import { AuthService } from './auth.service';
import { CsrfService } from './csrf/csrf.service';
import {
  AccessTokenResponseDto,
  ChallengeResponseDto,
  CurrentUserResponseDto,
  EmailChangeChallengeResponseDto,
  EmailChangeNewEmailResponseDto,
  LoginSuccessResponseDto,
  LoginTwoFactorRequiredResponseDto,
  RegisteredUserResponseDto,
} from './dto/auth-response.dto';
import { CompletePasswordResetDto } from './dto/complete-password-reset.dto';
import { ConfirmEmailChangeDto } from './dto/confirm-email-change.dto';
import { ConfirmTwoFactorSettingsDto } from './dto/confirm-two-factor-settings.dto';
import { LoginDto } from './dto/login.dto';
import { ResendEmailChangeOtpDto } from './dto/resend-email-change-otp.dto';
import { ResendRegistrationOtpDto } from './dto/resend-registration-otp.dto';
import { ResendTwoFactorOtpDto } from './dto/resend-two-factor-otp.dto';
import { StartEmailChangeDto } from './dto/start-email-change.dto';
import { StartPasswordResetDto } from './dto/start-password-reset.dto';
import { StartRegistrationDto } from './dto/start-registration.dto';
import { VerifyCurrentEmailChangeDto } from './dto/verify-current-email-change.dto';
import { VerifyPasswordResetDto } from './dto/verify-password-reset.dto';
import { VerifyRegistrationDto } from './dto/verify-registration.dto';
import { VerifyTwoFactorLoginDto } from './dto/verify-two-factor-login.dto';
import { JwtAuthGuard } from './jwt/jwt-auth.guard';
import * as jwtStrategy from './jwt/jwt.strategy';

type AuthenticatedRequest = express.Request & {
  user: jwtStrategy.AuthenticatedUser;
};

type RequestWithAuthCookies = Request & {
  cookies?: {
    refreshToken?: string;
    csrfToken?: string;
  };
};

@ApiTags('Auth')
@ApiExtraModels(
  LoginSuccessResponseDto,
  LoginTwoFactorRequiredResponseDto,
  AccessTokenResponseDto,
  ChallengeResponseDto,
  CurrentUserResponseDto,
  RegisteredUserResponseDto,
  EmailChangeChallengeResponseDto,
  EmailChangeNewEmailResponseDto,
)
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
  @ApiOperation({
    summary: 'Start registration',
    description:
      'Creates a temporary registration request and sends a six-digit verification code to the supplied email address.',
  })
  @ApiNoContentResponse({
    description: 'Verification code sent successfully',
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiConflictResponse({
    description: 'A user with this email already exists',
  })
  @ApiTooManyRequestsResponse({
    description: 'Registration or OTP rate limit exceeded',
  })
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
  @ApiOperation({
    summary: 'Confirm registration',
    description: 'Verifies the registration OTP and creates the user account.',
  })
  @ApiCreatedResponse({
    description: 'User registered and authenticated successfully',
    type: AccessTokenResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, code is invalid, or registration request expired',
  })
  @ApiConflictResponse({
    description: 'A user with this email already exists',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
  })
  async verifyRegistration(
    @Body() dto: VerifyRegistrationDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccessTokenResponseDto> {
    const result = await this.authService.verifyRegistration(dto);

    this.setAuthCookies(response, result.refreshToken);

    return {
      accessToken: result.accessToken,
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
  @ApiOperation({
    summary: 'Resend registration code',
    description:
      'Sends a new registration verification code if a pending registration exists.',
  })
  @ApiNoContentResponse({
    description: 'Verification code resent successfully',
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP resend cooldown or rate limit exceeded',
  })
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
  @ApiOperation({
    summary: 'Log in',
    description:
      'Authenticates the user. When 2FA is disabled, returns an access token and sets refreshToken and csrfToken cookies. When 2FA is enabled, returns a temporary challenge.',
  })
  @ApiOkResponse({
    description: 'Login accepted',
    schema: {
      oneOf: [
        {
          $ref: getSchemaPath(LoginSuccessResponseDto),
        },
        {
          $ref: getSchemaPath(LoginTwoFactorRequiredResponseDto),
        },
      ],
    },
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiUnauthorizedResponse({
    description: 'Email or password is incorrect',
  })
  @ApiTooManyRequestsResponse({
    description: 'Login rate limit exceeded',
  })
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
  @ApiOperation({
    summary: 'Verify login 2FA code',
    description:
      'Completes a two-factor login challenge, returns an access token, and sets refreshToken and csrfToken cookies.',
  })
  @ApiOkResponse({
    description: 'Two-factor login completed',
    type: AccessTokenResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, challenge expired, or code is invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Two-factor challenge is invalid',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
  })
  async verifyTwoFactorLogin(
    @Body() dto: VerifyTwoFactorLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AccessTokenResponseDto> {
    const result = await this.authService.verifyTwoFactorLogin(
      dto.challengeId,
      dto.code,
    );

    this.setAuthCookies(response, result.refreshToken);

    return {
      accessToken: result.accessToken,
    };
  }

  @Post('login/2fa/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  @ApiOperation({
    summary: 'Resend login 2FA code',
  })
  @ApiNoContentResponse({
    description: 'Two-factor code resent successfully',
  })
  @ApiBadRequestResponse({
    description: 'Challenge is missing, invalid, or expired',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP resend cooldown or rate limit exceeded',
  })
  async resendTwoFactorLoginOtp(
    @Body() dto: ResendTwoFactorOtpDto,
  ): Promise<void> {
    await this.authService.resendTwoFactorLoginOtp(dto.challengeId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get current user',
    description:
      'Returns the current user loaded from the database using the access token.',
  })
  @ApiOkResponse({
    description: 'Current user returned successfully',
    type: CurrentUserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description:
      'Access token is missing, invalid, expired, or its user no longer exists',
  })
  getCurrentUser(@Req() request: AuthenticatedRequest): CurrentUserResponseDto {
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
  @ApiCookieAuth('refresh-token')
  @ApiHeader({
    name: 'x-csrf-token',
    description: 'CSRF token copied from the readable csrfToken cookie',
    required: true,
  })
  @ApiOperation({
    summary: 'Refresh access token',
    description:
      'Uses the HttpOnly refreshToken cookie and double-submit CSRF validation to issue a new access token.',
  })
  @ApiOkResponse({
    description: 'New access token issued',
    type: AccessTokenResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'CSRF token is missing or invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Refresh token is missing, invalid, expired, or revoked',
  })
  @ApiTooManyRequestsResponse({
    description: 'Refresh rate limit exceeded',
  })
  async refresh(
    @Req() request: RequestWithAuthCookies,
  ): Promise<AccessTokenResponseDto> {
    this.assertValidCsrfToken(request);

    const refreshToken = request.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    return this.authService.refresh(refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth('refresh-token')
  @ApiHeader({
    name: 'x-csrf-token',
    description: 'CSRF token copied from the readable csrfToken cookie',
    required: true,
  })
  @ApiOperation({
    summary: 'Log out',
    description:
      'Revokes the current refresh session and clears authentication cookies.',
  })
  @ApiNoContentResponse({
    description: 'Logout completed successfully',
  })
  @ApiForbiddenResponse({
    description: 'CSRF token is missing or invalid',
  })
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
      path: '/',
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
  @ApiOperation({
    summary: 'Start password reset',
    description:
      'Creates a password-reset request and sends a verification code. The response should not reveal whether the email exists.',
  })
  @ApiNoContentResponse({
    description: 'Password-reset request accepted',
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiTooManyRequestsResponse({
    description: 'Password-reset rate limit exceeded',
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
  @ApiOperation({
    summary: 'Verify password-reset code',
    description:
      'Verifies the OTP and returns a challenge identifier that can be used once to set a new password.',
  })
  @ApiOkResponse({
    description: 'Password-reset code verified',
    type: ChallengeResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, code is invalid, or request expired',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
  })
  async verifyPasswordReset(
    @Body() dto: VerifyPasswordResetDto,
  ): Promise<ChallengeResponseDto> {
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
  @ApiOperation({
    summary: 'Complete password reset',
    description:
      'Sets a new password using a verified challenge and revokes existing refresh sessions.',
  })
  @ApiNoContentResponse({
    description: 'Password changed successfully',
  })
  @ApiBadRequestResponse({
    description: 'Request validation failed or challenge is invalid or expired',
  })
  @ApiTooManyRequestsResponse({
    description: 'Password-reset completion rate limit exceeded',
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
  @ApiOperation({
    summary: 'Resend password-reset code',
  })
  @ApiNoContentResponse({
    description: 'Password-reset code resent successfully',
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP resend cooldown or rate limit exceeded',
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Start enabling 2FA',
    description:
      'Sends a verification code to the authenticated user email address.',
  })
  @ApiOkResponse({
    description: 'Two-factor settings challenge created',
    type: ChallengeResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiConflictResponse({
    description: 'Two-factor authentication is already enabled',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP rate limit exceeded',
  })
  async startTwoFactorEnable(
    @Req() request: AuthenticatedRequest,
  ): Promise<ChallengeResponseDto> {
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Confirm enabling 2FA',
  })
  @ApiNoContentResponse({
    description: 'Two-factor authentication enabled',
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, challenge expired, or code is invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Start disabling 2FA',
    description:
      'Sends a verification code to the authenticated user email address.',
  })
  @ApiOkResponse({
    description: 'Two-factor settings challenge created',
    type: ChallengeResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiConflictResponse({
    description: 'Two-factor authentication is already disabled',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP rate limit exceeded',
  })
  async startTwoFactorDisable(
    @Req() request: AuthenticatedRequest,
  ): Promise<ChallengeResponseDto> {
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Confirm disabling 2FA',
  })
  @ApiNoContentResponse({
    description: 'Two-factor authentication disabled',
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, challenge expired, or code is invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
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

  @Post('2fa/settings/resend')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({
    default: {
      limit: 3,
      ttl: 60_000,
    },
  })
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Resend 2FA settings code',
  })
  @ApiNoContentResponse({
    description: 'Two-factor settings code resent successfully',
  })
  @ApiBadRequestResponse({
    description: 'Challenge is missing, invalid, or expired',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP resend cooldown or rate limit exceeded',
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Start email change',
    description:
      'Checks the current password and starts the secure email-change flow. Users with 2FA first verify the current email; other users proceed directly to new-email verification.',
  })
  @ApiOkResponse({
    description: 'Email-change challenge created',
    type: EmailChangeChallengeResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Request body validation failed',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is invalid or current password is incorrect',
  })
  @ApiConflictResponse({
    description:
      'The new email is already used or is equal to the current email',
  })
  @ApiTooManyRequestsResponse({
    description: 'Email-change rate limit exceeded',
  })
  async startEmailChange(
    @Req() request: AuthenticatedRequest,
    @Body() dto: StartEmailChangeDto,
  ): Promise<EmailChangeChallengeResponseDto> {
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Verify current email for email change',
    description:
      'Verifies the code sent to the current email and sends a new code to the requested email address.',
  })
  @ApiOkResponse({
    description: 'Current email verified',
    type: EmailChangeNewEmailResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, challenge expired, or code is invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
  })
  async verifyCurrentEmailChange(
    @Req() request: AuthenticatedRequest,
    @Body() dto: VerifyCurrentEmailChangeDto,
  ): Promise<EmailChangeNewEmailResponseDto> {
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Confirm new email',
    description:
      'Verifies the code sent to the new email, updates the account email, and revokes refresh sessions.',
  })
  @ApiNoContentResponse({
    description: 'Email changed successfully',
  })
  @ApiBadRequestResponse({
    description:
      'Request validation failed, challenge expired, or code is invalid',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiConflictResponse({
    description: 'The new email is already in use',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP verification rate limit exceeded',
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
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Resend email-change code',
    description: 'Resends the code for the current email-change step.',
  })
  @ApiOkResponse({
    description: 'Email-change code resent successfully',
    type: EmailChangeChallengeResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Challenge is missing, invalid, or expired',
  })
  @ApiUnauthorizedResponse({
    description: 'Access token is missing or invalid',
  })
  @ApiTooManyRequestsResponse({
    description: 'OTP resend cooldown or rate limit exceeded',
  })
  async resendEmailChangeOtp(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ResendEmailChangeOtpDto,
  ): Promise<EmailChangeChallengeResponseDto> {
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
      path: '/',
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
