import { Injectable } from '@nestjs/common';

import { RedisService } from '../../redis/redis.service';

type PendingRegistration = {
  email: string;
  passwordHash: string;
};

const PENDING_REGISTRATION_TTL_SECONDS = 10 * 60;

@Injectable()
export class PendingRegistrationService {
  constructor(private readonly redisService: RedisService) {}

  async save(data: PendingRegistration): Promise<void> {
    const email = this.normalizeEmail(data.email);
    const key = this.buildKey(email);

    await this.redisService.set(
      key,
      JSON.stringify({
        email,
        passwordHash: data.passwordHash,
      }),
      PENDING_REGISTRATION_TTL_SECONDS,
    );
  }

  async get(email: string): Promise<PendingRegistration | null> {
    const normalizedEmail = this.normalizeEmail(email);
    const key = this.buildKey(normalizedEmail);

    const value = await this.redisService.get(key);

    if (value === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(value);

    if (!this.isPendingRegistration(parsed)) {
      await this.redisService.delete(key);
      return null;
    }

    return parsed;
  }

  async delete(email: string): Promise<void> {
    const normalizedEmail = this.normalizeEmail(email);

    await this.redisService.delete(this.buildKey(normalizedEmail));
  }

  private buildKey(email: string): string {
    return `auth:pending-registration:${email}`;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private isPendingRegistration(value: unknown): value is PendingRegistration {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const registration = value as Record<string, unknown>;

    return (
      typeof registration.email === 'string' &&
      typeof registration.passwordHash === 'string'
    );
  }
}
