import { MailContent } from '../types/mail-content.type';

type TwoFactorSettingsOtpTemplateParams = {
  code: string;
  expiresInMinutes: number;
  action: 'enable' | 'disable';
};

export function createTwoFactorSettingsOtpTemplate(
  params: TwoFactorSettingsOtpTemplateParams,
): MailContent {
  const { code, expiresInMinutes, action } = params;

  const isEnabling = action === 'enable';

  const subject = isEnabling
    ? 'Подтверждение включения двухфакторной аутентификации'
    : 'Подтверждение отключения двухфакторной аутентификации';

  const title = isEnabling
    ? 'Подтвердите включение 2FA'
    : 'Подтвердите отключение 2FA';

  const description = isEnabling
    ? 'Введите этот код в Linker, чтобы включить двухфакторную аутентификацию.'
    : 'Введите этот код в Linker, чтобы отключить двухфакторную аутентификацию.';

  const securityWarning = isEnabling
    ? 'Если вы не запрашивали включение двухфакторной аутентификации, просто проигнорируйте это письмо.'
    : 'Если вы не запрашивали отключение двухфакторной аутентификации, не вводите код и проверьте безопасность аккаунта.';

  return {
    subject,

    text: [
      description,
      `Ваш код: ${code}`,
      `Код действует ${expiresInMinutes} минут.`,
      securityWarning,
    ].join('\n\n'),

    html: `
      <!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>${subject}</title>
        </head>
        <body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,sans-serif;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  style="max-width:560px;background:#ffffff;border-radius:12px;padding:32px;"
                >
                  <tr>
                    <td>
                      <h1 style="margin:0 0 16px;font-size:24px;">
                        ${title}
                      </h1>

                      <p style="margin:0 0 24px;font-size:16px;line-height:24px;">
                        ${description}
                      </p>

                      <div
                        style="
                          margin:0 0 24px;
                          padding:16px;
                          text-align:center;
                          font-size:32px;
                          font-weight:700;
                          letter-spacing:8px;
                          background:#f2f2f2;
                          border-radius:8px;
                        "
                      >
                        ${code}
                      </div>

                      <p style="margin:0 0 16px;font-size:14px;line-height:20px;">
                        Код действует ${expiresInMinutes} минут.
                      </p>

                      <p style="margin:0;font-size:14px;line-height:20px;color:#666666;">
                        ${securityWarning}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  };
}
