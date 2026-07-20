import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { RedisService } from '../../redis/redis.service';

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

export type AuthSession = {
  userId: string;
  email: string;
};

@Injectable()
export class SessionService {
  constructor(private readonly redisService: RedisService) {}

  async create(data: AuthSession): Promise<string> {
    const sessionId = randomUUID();

    await this.redisService.set(
      this.buildKey(sessionId),
      JSON.stringify(data),
      SESSION_TTL_SECONDS,
    );

    return sessionId;
  }

  async get(sessionId: string): Promise<AuthSession | null> {
    const value = await this.redisService.get(this.buildKey(sessionId));

    if (value === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(value);

    if (!this.isAuthSession(parsed)) {
      await this.delete(sessionId);
      return null;
    }

    return parsed;
  }

  async delete(sessionId: string): Promise<void> {
    await this.redisService.delete(this.buildKey(sessionId));
  }

  private buildKey(sessionId: string): string {
    return `auth:session:${sessionId}`;
  }

  private isAuthSession(value: unknown): value is AuthSession {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const session = value as Record<string, unknown>;

    return (
      typeof session.userId === 'string' && typeof session.email === 'string'
    );
  }
}
