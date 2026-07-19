import { describe, expect, it } from '@jest/globals';
import { passwordResetOtpTemplate } from './password-reset-otp.template';

describe('passwordResetOtpTemplate', () => {
  it('should generate password reset email content', () => {
    const result = passwordResetOtpTemplate({
      code: '654321',
      expiresInMinutes: 15,
    });

    expect(result.subject).toBe('Сброс пароля в Linker');

    expect(result.text).toContain('654321');
    expect(result.text).toContain('15 минут');

    expect(result.html).toContain('654321');
    expect(result.html).toContain('15 минут');
    expect(result.html).toContain('Сброс пароля');
  });
});
