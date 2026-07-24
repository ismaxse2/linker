import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { RedisService } from '../../redis/redis.service';

const EMAIL_CHANGE_CHALLENGE_TTL_SECONDS = 10 * 60;

export type EmailChangeStep = 'verify-current-email' | 'verify-new-email';

export type EmailChangeChallenge = {
  userId: string;
  currentEmail: string;
  newEmail: string;
  step: EmailChangeStep;
};

@Injectable()
export class EmailChangeChallengeService {
  constructor(private readonly redisService: RedisService) {}

  async create(data: EmailChangeChallenge): Promise<string> {
    const challengeId = randomUUID();

    await this.redisService.set(
      this.buildKey(challengeId),
      JSON.stringify(data),
      EMAIL_CHANGE_CHALLENGE_TTL_SECONDS,
    );

    return challengeId;
  }

  async get(challengeId: string): Promise<EmailChangeChallenge | null> {
    const value = await this.redisService.get(this.buildKey(challengeId));

    if (value === null) {
      return null;
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(value);
    } catch {
      await this.delete(challengeId);
      return null;
    }

    if (!this.isEmailChangeChallenge(parsed)) {
      await this.delete(challengeId);
      return null;
    }

    return parsed;
  }

  async update(challengeId: string, data: EmailChangeChallenge): Promise<void> {
    await this.redisService.set(
      this.buildKey(challengeId),
      JSON.stringify(data),
      EMAIL_CHANGE_CHALLENGE_TTL_SECONDS,
    );
  }

  async delete(challengeId: string): Promise<void> {
    await this.redisService.delete(this.buildKey(challengeId));
  }

  private buildKey(challengeId: string): string {
    return `auth:email-change-challenge:${challengeId}`;
  }

  private isEmailChangeChallenge(
    value: unknown,
  ): value is EmailChangeChallenge {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const challenge = value as Record<string, unknown>;

    return (
      typeof challenge.userId === 'string' &&
      typeof challenge.currentEmail === 'string' &&
      typeof challenge.newEmail === 'string' &&
      (challenge.step === 'verify-current-email' ||
        challenge.step === 'verify-new-email')
    );
  }
}
