import { describe, expect, it } from '@jest/globals';

import { emailChangeCurrentOtpTemplate } from './email-change-current-otp.template';

describe('emailChangeCurrentOtpTemplate', () => {
  it('should create email with OTP and expiration time', () => {
    const result = emailChangeCurrentOtpTemplate({
      code: '123456',
      expiresInMinutes: 10,
    });

    expect(result.subject).toBe('Подтверждение смены email — Linker');

    expect(result.text).toContain('123456');
    expect(result.text).toContain('10 минут');

    expect(result.html).toContain('123456');
    expect(result.html).toContain('10 минут');
  });
});
