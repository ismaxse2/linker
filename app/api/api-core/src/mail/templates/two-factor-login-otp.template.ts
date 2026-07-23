export type TwoFactorLoginOtpTemplateData = {
  code: string;
  expiresInMinutes: number;
};

export type MailTemplate = {
  subject: string;
  text: string;
  html: string;
};

export function createTwoFactorLoginOtpTemplate(
  data: TwoFactorLoginOtpTemplateData,
): MailTemplate {
  const { code, expiresInMinutes } = data;

  return {
    subject: 'Код подтверждения входа в Linker',

    text: [
      'Подтверждение входа в Linker',
      '',
      `Ваш код подтверждения: ${code}`,
      '',
      `Код действует ${expiresInMinutes} минут.`,
      'Никому не сообщайте этот код.',
      '',
      'Если вы не пытались войти в аккаунт, проигнорируйте это письмо.',
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Подтверждение входа в Linker</title>
        </head>
        <body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,sans-serif;color:#1f2937;">
          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
            border="0"
            style="background:#f4f6f8;padding:32px 16px;"
          >
            <tr>
              <td align="center">
                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  border="0"
                  style="max-width:560px;background:#ffffff;border-radius:16px;padding:32px;"
                >
                  <tr>
                    <td>
                      <h1 style="margin:0 0 16px;font-size:24px;line-height:32px;">
                        Подтверждение входа
                      </h1>

                      <p style="margin:0 0 24px;font-size:16px;line-height:24px;">
                        Используйте этот код, чтобы завершить вход в Linker:
                      </p>

                      <div
                        style="
                          margin:0 0 24px;
                          padding:20px;
                          border-radius:12px;
                          background:#f3f4f6;
                          text-align:center;
                          font-size:32px;
                          font-weight:700;
                          letter-spacing:8px;
                        "
                      >
                        ${code}
                      </div>

                      <p style="margin:0 0 12px;font-size:14px;line-height:22px;color:#4b5563;">
                        Код действует ${expiresInMinutes} минут.
                      </p>

                      <p style="margin:0 0 12px;font-size:14px;line-height:22px;color:#4b5563;">
                        Никому не сообщайте этот код.
                      </p>

                      <p style="margin:24px 0 0;font-size:14px;line-height:22px;color:#6b7280;">
                        Если вы не пытались войти в аккаунт, просто проигнорируйте это письмо.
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
