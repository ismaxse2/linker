import { describe, expect, it } from '@jest/globals';

import { createTwoFactorSettingsOtpTemplate } from './two-factor-settings-otp.template';

describe('createTwoFactorSettingsOtpTemplate', () => {
  it('should generate email content for enabling 2FA', () => {
    const result = createTwoFactorSettingsOtpTemplate({
      code: '123456',
      expiresInMinutes: 10,
      action: 'enable',
    });

    expect(result.subject).toBe(
      'Подтверждение включения двухфакторной аутентификации',
    );

    expect(result.text).toContain('123456');
    expect(result.text).toContain('10 минут');
    expect(result.text).toContain('включить двухфакторную аутентификацию');

    expect(result.html).toContain('123456');
    expect(result.html).toContain('10 минут');
    expect(result.html).toContain('Подтвердите включение 2FA');
  });

  it('should generate email content for disabling 2FA', () => {
    const result = createTwoFactorSettingsOtpTemplate({
      code: '654321',
      expiresInMinutes: 10,
      action: 'disable',
    });

    expect(result.subject).toBe(
      'Подтверждение отключения двухфакторной аутентификации',
    );

    expect(result.text).toContain('654321');
    expect(result.text).toContain('10 минут');
    expect(result.text).toContain('отключить двухфакторную аутентификацию');
    expect(result.text).toContain('проверьте безопасность аккаунта');

    expect(result.html).toContain('654321');
    expect(result.html).toContain('10 минут');
    expect(result.html).toContain('Подтвердите отключение 2FA');
    expect(result.html).toContain('проверьте безопасность аккаунта');
  });
});
