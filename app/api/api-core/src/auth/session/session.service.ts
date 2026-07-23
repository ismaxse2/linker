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
    const sessionKey = this.buildSessionKey(sessionId);
    const userSessionsKey = this.buildUserSessionsKey(data.userId);

    await this.redisService.set(
      sessionKey,
      JSON.stringify(data),
      SESSION_TTL_SECONDS,
    );

    await this.redisService.addToSet(userSessionsKey, sessionId);

    await this.redisService.expire(userSessionsKey, SESSION_TTL_SECONDS);

    return sessionId;
  }

  async get(sessionId: string): Promise<AuthSession | null> {
    const sessionKey = this.buildSessionKey(sessionId);
    const value = await this.redisService.get(sessionKey);

    if (value === null) {
      return null;
    }

    const session = this.parseSession(value);

    if (session === null) {
      await this.redisService.delete(sessionKey);
      return null;
    }

    return session;
  }

  async delete(sessionId: string): Promise<void> {
    const sessionKey = this.buildSessionKey(sessionId);
    const value = await this.redisService.get(sessionKey);

    await this.redisService.delete(sessionKey);

    if (value === null) {
      return;
    }

    const session = this.parseSession(value);

    if (session === null) {
      return;
    }

    await this.redisService.removeFromSet(
      this.buildUserSessionsKey(session.userId),
      sessionId,
    );
  }

  async deleteAllByUserId(userId: string): Promise<void> {
    const userSessionsKey = this.buildUserSessionsKey(userId);

    const sessionIds = await this.redisService.getSetMembers(userSessionsKey);

    await Promise.all(
      sessionIds.map((sessionId) =>
        this.redisService.delete(this.buildSessionKey(sessionId)),
      ),
    );

    await this.redisService.delete(userSessionsKey);
  }

  private buildSessionKey(sessionId: string): string {
    return `auth:session:${sessionId}`;
  }

  private buildUserSessionsKey(userId: string): string {
    return `auth:user-sessions:${userId}`;
  }

  private parseSession(value: string): AuthSession | null {
    let parsed: unknown;

    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }

    if (!this.isAuthSession(parsed)) {
      return null;
    }

    return parsed;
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
