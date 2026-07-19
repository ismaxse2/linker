import { describe, expect, it } from '@jest/globals';
import { registrationOtpTemplate } from './registration-otp.template';

describe('registrationOtpTemplate', () => {
  it('should generate registration email content', () => {
    const result = registrationOtpTemplate({
      code: '123456',
      expiresInMinutes: 10,
    });

    expect(result.subject).toBe('Подтверждение регистрации в Linker');

    expect(result.text).toContain('123456');
    expect(result.text).toContain('10 минут');

    expect(result.html).toContain('123456');
    expect(result.html).toContain('10 минут');
    expect(result.html).toContain('Подтвердите регистрацию');
  });
});
