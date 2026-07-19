import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';

@Injectable()
export class PasswordHasherService {
  async hash(password: string): Promise<string> {
    const result: unknown = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    if (typeof result !== 'string') {
      throw new Error('Argon2 returned an invalid password hash');
    }

    return result;
  }

  async verify(passwordHash: string, password: string): Promise<boolean> {
    const result: unknown = await argon2.verify(passwordHash, password);

    if (typeof result !== 'boolean') {
      throw new Error('Argon2 returned an invalid verification result');
    }

    return result;
  }
}
