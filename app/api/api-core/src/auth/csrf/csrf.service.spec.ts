import { describe, expect, it } from '@jest/globals';
import { CsrfService } from './csrf.service';

describe('CsrfService', () => {
  const service = new CsrfService();

  describe('generateToken', () => {
    it('should generate a non-empty random token', () => {
      const token = service.generateToken();

      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should generate different tokens', () => {
      const firstToken = service.generateToken();
      const secondToken = service.generateToken();

      expect(firstToken).not.toBe(secondToken);
    });

    it('should generate base64url-safe token', () => {
      const token = service.generateToken();

      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    });
  });

  describe('validateToken', () => {
    it('should return true when tokens match', () => {
      const token = service.generateToken();

      const result = service.validateToken(token, token);

      expect(result).toBe(true);
    });

    it('should return false when tokens do not match', () => {
      const result = service.validateToken(
        'cookie-token',
        'different-header-token',
      );

      expect(result).toBe(false);
    });

    it('should return false when cookie token is missing', () => {
      const result = service.validateToken(undefined, 'header-token');

      expect(result).toBe(false);
    });

    it('should return false when header token is missing', () => {
      const result = service.validateToken('cookie-token', undefined);

      expect(result).toBe(false);
    });

    it('should return false when both tokens are missing', () => {
      const result = service.validateToken(undefined, undefined);

      expect(result).toBe(false);
    });

    it('should return false when token lengths differ', () => {
      const result = service.validateToken('short', 'much-longer-token');

      expect(result).toBe(false);
    });
  });
});
