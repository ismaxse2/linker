import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

import { RedisService } from '../../redis/redis.service';
import { OtpPurpose } from './otp-purpose.type';

const OTP_COOLDOWN_SECONDS = 60;

@Injectable()
export class OtpCooldownService {
  constructor(private readonly redisService: RedisService) {}

  async assertCanSend(purpose: OtpPurpose, identifier: string): Promise<void> {
    const normalizedIdentifier = identifier.trim().toLowerCase();
    const key = this.buildKey(purpose, normalizedIdentifier);

    const created = await this.redisService.setIfNotExists(
      key,
      '1',
      OTP_COOLDOWN_SECONDS,
    );

    if (!created) {
      throw new HttpException(
        'Verification code was sent recently. Try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private buildKey(purpose: OtpPurpose, identifier: string): string {
    return `otp:${purpose}:${identifier}:cooldown`;
  }
}
