import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { StartRegistrationDto } from './dto/start-registration.dto';
import { VerifyRegistrationDto } from './dto/verify-registration.dto';
import { ResendRegistrationOtpDto } from './dto/resend-registration-otp.dto';
import { Throttle } from '@nestjs/throttler';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
}
