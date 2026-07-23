import { describe, expect, it } from '@jest/globals';
import { createTwoFactorLoginOtpTemplate } from './two-factor-login-otp.template';

describe('createTwoFactorLoginOtpTemplate', () => {
  it('should create two-factor login email template', () => {
    const result = createTwoFactorLoginOtpTemplate({
      code: '301531',
      expiresInMinutes: 10,
    });

    expect(result.subject).toBe('Код подтверждения входа в Linker');

    expect(result.text).toContain('301531');
    expect(result.text).toContain('10 минут');

    expect(result.html).toContain('301531');
    expect(result.html).toContain('10 минут');
    expect(result.html).toContain('Подтверждение входа');
  });
});
