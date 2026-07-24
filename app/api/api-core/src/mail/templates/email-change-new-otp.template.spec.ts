import { describe, expect, it } from '@jest/globals';

import { emailChangeNewOtpTemplate } from './email-change-new-otp.template';

describe('emailChangeNewOtpTemplate', () => {
  it('should create email with OTP and expiration time', () => {
    const result = emailChangeNewOtpTemplate({
      code: '654321',
      expiresInMinutes: 10,
    });

    expect(result.subject).toBe('Подтверждение нового email — Linker');

    expect(result.text).toContain('654321');
    expect(result.text).toContain('10 минут');

    expect(result.html).toContain('654321');
    expect(result.html).toContain('10 минут');
  });
});
