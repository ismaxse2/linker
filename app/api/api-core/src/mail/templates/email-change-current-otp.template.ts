type EmailChangeCurrentOtpTemplateData = {
  code: string;
  expiresInMinutes: number;
};

type MailContent = {
  subject: string;
  text: string;
  html: string;
};

export function emailChangeCurrentOtpTemplate(
  data: EmailChangeCurrentOtpTemplateData,
): MailContent {
  const { code, expiresInMinutes } = data;

  return {
    subject: 'Подтверждение смены email — Linker',

    text: [
      'Вы запросили смену email в Linker.',
      '',
      `Код подтверждения: ${code}`,
      '',
      `Код действует ${expiresInMinutes} минут.`,
      '',
      'Если вы не запрашивали смену email, никому не сообщайте этот код.',
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Подтверждение смены email</title>
        </head>
        <body style="margin: 0; padding: 0; background: #f5f5f5;">
          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
            style="background: #f5f5f5; padding: 32px 16px;"
          >
            <tr>
              <td align="center">
                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  style="
                    max-width: 560px;
                    background: #ffffff;
                    border-radius: 12px;
                    padding: 32px;
                    font-family: Arial, sans-serif;
                  "
                >
                  <tr>
                    <td>
                      <h1 style="margin: 0 0 20px; font-size: 24px;">
                        Подтверждение смены email
                      </h1>

                      <p style="margin: 0 0 16px; line-height: 1.5;">
                        Вы запросили смену email в Linker.
                      </p>

                      <p style="margin: 0 0 12px; line-height: 1.5;">
                        Введите этот код для подтверждения действия:
                      </p>

                      <p
                        style="
                          margin: 24px 0;
                          font-size: 32px;
                          font-weight: 700;
                          letter-spacing: 8px;
                          text-align: center;
                        "
                      >
                        ${code}
                      </p>

                      <p style="margin: 0 0 16px; line-height: 1.5;">
                        Код действует ${expiresInMinutes} минут.
                      </p>

                      <p
                        style="
                          margin: 0;
                          color: #666666;
                          font-size: 14px;
                          line-height: 1.5;
                        "
                      >
                        Если вы не запрашивали смену email,
                        никому не сообщайте этот код.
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
