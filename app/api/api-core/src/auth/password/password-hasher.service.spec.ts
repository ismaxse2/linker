import { beforeEach, describe, expect, it } from '@jest/globals';
import { PasswordHasherService } from './password-hasher.service';

describe('PasswordHasherService', () => {
  let service: PasswordHasherService;

  beforeEach(() => {
    service = new PasswordHasherService();
  });

  describe('hash', () => {
    it('should hash password', async () => {
      const password = 'StrongPassword123!';

      const hash = await service.hash(password);

      expect(hash).not.toBe(password);
      expect(hash).toContain('$argon2id$');
    });

    it('should generate different hashes for the same password', async () => {
      const password = 'StrongPassword123!';

      const firstHash = await service.hash(password);
      const secondHash = await service.hash(password);

      expect(firstHash).not.toBe(secondHash);
    });
  });

  describe('verify', () => {
    it('should return true for correct password', async () => {
      const password = 'StrongPassword123!';
      const hash = await service.hash(password);

      const result = await service.verify(hash, password);

      expect(result).toBe(true);
    });

    it('should return false for incorrect password', async () => {
      const hash = await service.hash('StrongPassword123!');

      const result = await service.verify(hash, 'WrongPassword123!');

      expect(result).toBe(false);
    });
  });
});
