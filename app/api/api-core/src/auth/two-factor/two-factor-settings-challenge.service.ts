import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { RedisService } from '../../redis/redis.service';

const TWO_FACTOR_SETTINGS_CHALLENGE_TTL_SECONDS = 10 * 60;

export type TwoFactorSettingsAction = 'enable' | 'disable';

export type TwoFactorSettingsChallenge = {
  userId: string;
  email: string;
  action: TwoFactorSettingsAction;
};

@Injectable()
export class TwoFactorSettingsChallengeService {
  constructor(private readonly redisService: RedisService) {}

  async create(data: TwoFactorSettingsChallenge): Promise<string> {
    const challengeId = randomUUID();

    await this.redisService.set(
      this.buildKey(challengeId),
      JSON.stringify(data),
      TWO_FACTOR_SETTINGS_CHALLENGE_TTL_SECONDS,
    );

    return challengeId;
  }

  async get(challengeId: string): Promise<TwoFactorSettingsChallenge | null> {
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

    if (!this.isTwoFactorSettingsChallenge(parsed)) {
      await this.delete(challengeId);
      return null;
    }

    return parsed;
  }

  async delete(challengeId: string): Promise<void> {
    await this.redisService.delete(this.buildKey(challengeId));
  }

  private buildKey(challengeId: string): string {
    return `auth:2fa-settings-challenge:${challengeId}`;
  }

  private isTwoFactorSettingsChallenge(
    value: unknown,
  ): value is TwoFactorSettingsChallenge {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const challenge = value as Record<string, unknown>;

    return (
      typeof challenge.userId === 'string' &&
      typeof challenge.email === 'string' &&
      (challenge.action === 'enable' || challenge.action === 'disable')
    );
  }
}
