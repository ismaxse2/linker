type EmailChangeNewOtpTemplateData = {
  code: string;
  expiresInMinutes: number;
};

type MailContent = {
  subject: string;
  text: string;
  html: string;
};

export function emailChangeNewOtpTemplate(
  data: EmailChangeNewOtpTemplateData,
): MailContent {
  const { code, expiresInMinutes } = data;

  return {
    subject: 'Подтверждение нового email — Linker',

    text: [
      'Этот email был указан как новый адрес для аккаунта Linker.',
      '',
      `Код подтверждения: ${code}`,
      '',
      `Код действует ${expiresInMinutes} минут.`,
      '',
      'Если вы не запрашивали смену email, проигнорируйте это письмо.',
    ].join('\n'),

    html: `
      <!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Подтверждение нового email</title>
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
                        Подтверждение нового email
                      </h1>

                      <p style="margin: 0 0 16px; line-height: 1.5;">
                        Этот email был указан как новый адрес
                        для аккаунта Linker.
                      </p>

                      <p style="margin: 0 0 12px; line-height: 1.5;">
                        Введите этот код, чтобы подтвердить новый адрес:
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
                        проигнорируйте это письмо.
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
