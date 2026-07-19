import { MailContent } from '../types/mail-content.type';

type PasswordResetOtpTemplateParams = {
  code: string;
  expiresInMinutes: number;
};

export function passwordResetOtpTemplate(
  params: PasswordResetOtpTemplateParams,
): MailContent {
  const { code, expiresInMinutes } = params;

  return {
    subject: 'Сброс пароля в Linker',

    text: [
      'Вы запросили сброс пароля в Linker.',
      `Ваш код подтверждения: ${code}`,
      `Код действует ${expiresInMinutes} минут.`,
      'Если вы не запрашивали сброс пароля, проигнорируйте это письмо.',
    ].join('\n\n'),

    html: `
      <!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Сброс пароля</title>
        </head>
        <body
          style="
            margin: 0;
            padding: 24px;
            background: #f5f5f5;
            font-family: Arial, sans-serif;
          "
        >
          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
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
                    padding: 32px;
                    background: #ffffff;
                    border-radius: 12px;
                  "
                >
                  <tr>
                    <td>
                      <h1
                        style="
                          margin: 0 0 16px;
                          font-size: 24px;
                          line-height: 32px;
                        "
                      >
                        Сброс пароля
                      </h1>

                      <p
                        style="
                          margin: 0 0 24px;
                          font-size: 16px;
                          line-height: 24px;
                        "
                      >
                        Введите этот код в Linker, чтобы подтвердить сброс
                        пароля:
                      </p>

                      <div
                        style="
                          margin: 0 0 24px;
                          padding: 16px;
                          text-align: center;
                          font-size: 32px;
                          font-weight: 700;
                          letter-spacing: 8px;
                          background: #f2f2f2;
                          border-radius: 8px;
                        "
                      >
                        ${code}
                      </div>

                      <p
                        style="
                          margin: 0 0 16px;
                          font-size: 14px;
                          line-height: 20px;
                        "
                      >
                        Код действует ${expiresInMinutes} минут.
                      </p>

                      <p
                        style="
                          margin: 0;
                          font-size: 14px;
                          line-height: 20px;
                          color: #666666;
                        "
                      >
                        Если вы не запрашивали сброс пароля, проигнорируйте это
                        письмо. Ваш пароль останется без изменений.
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
