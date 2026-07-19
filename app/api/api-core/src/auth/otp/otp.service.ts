import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

import { RedisService } from '../../redis/redis.service';
import { OtpPurpose } from './otp-purpose.type';

const OTP_LENGTH = 6;
const OTP_TTL_SECONDS = 10 * 60;
const OTP_MAX_ATTEMPTS = 5;

@Injectable()
export class OtpService {
  private readonly secret: string;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {
    this.secret = this.configService.getOrThrow<string>('OTP_SECRET');
  }

  async generate(purpose: OtpPurpose, identifier: string): Promise<string> {
    const normalizedIdentifier = this.normalizeIdentifier(identifier);
    const code = this.generateCode();

    const otpKey = this.buildOtpKey(purpose, normalizedIdentifier);
    const attemptsKey = this.buildAttemptsKey(purpose, normalizedIdentifier);

    const codeHash = this.hashCode(purpose, normalizedIdentifier, code);

    await this.redisService.set(otpKey, codeHash, OTP_TTL_SECONDS);

    await this.redisService.delete(attemptsKey);

    return code;
  }

  async verify(
    purpose: OtpPurpose,
    identifier: string,
    code: string,
  ): Promise<boolean> {
    const normalizedIdentifier = this.normalizeIdentifier(identifier);

    const otpKey = this.buildOtpKey(purpose, normalizedIdentifier);
    const attemptsKey = this.buildAttemptsKey(purpose, normalizedIdentifier);

    const storedHash = await this.redisService.get(otpKey);

    if (storedHash === null) {
      return false;
    }

    const attempts = await this.redisService.increment(attemptsKey);

    if (attempts === 1) {
      await this.redisService.expire(attemptsKey, OTP_TTL_SECONDS);
    }

    if (attempts >= OTP_MAX_ATTEMPTS) {
      await this.deleteChallenge(otpKey, attemptsKey);
      return false;
    }

    const receivedHash = this.hashCode(purpose, normalizedIdentifier, code);

    const isValid = this.compareHashes(storedHash, receivedHash);

    if (!isValid) {
      return false;
    }

    await this.deleteChallenge(otpKey, attemptsKey);

    return true;
  }

  private generateCode(): string {
    const maximum = 10 ** OTP_LENGTH;
    const value = randomInt(0, maximum);

    return value.toString().padStart(OTP_LENGTH, '0');
  }

  private hashCode(
    purpose: OtpPurpose,
    identifier: string,
    code: string,
  ): string {
    return createHmac('sha256', this.secret)
      .update(`${purpose}:${identifier}:${code}`)
      .digest('hex');
  }

  private compareHashes(storedHash: string, receivedHash: string): boolean {
    const storedBuffer = Buffer.from(storedHash, 'hex');
    const receivedBuffer = Buffer.from(receivedHash, 'hex');

    if (storedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return timingSafeEqual(storedBuffer, receivedBuffer);
  }

  private normalizeIdentifier(identifier: string): string {
    return identifier.trim();
  }

  private buildOtpKey(purpose: OtpPurpose, identifier: string): string {
    return `otp:${purpose}:${identifier}`;
  }

  private buildAttemptsKey(purpose: OtpPurpose, identifier: string): string {
    return `otp:${purpose}:${identifier}:attempts`;
  }

  private async deleteChallenge(
    otpKey: string,
    attemptsKey: string,
  ): Promise<void> {
    await Promise.all([
      this.redisService.delete(otpKey),
      this.redisService.delete(attemptsKey),
    ]);
  }
}
