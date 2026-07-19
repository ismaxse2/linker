import { MailContent } from '../types/mail-content.type';

type RegistrationOtpTemplateParams = {
  code: string;
  expiresInMinutes: number;
};

export function registrationOtpTemplate(
  params: RegistrationOtpTemplateParams,
): MailContent {
  const { code, expiresInMinutes } = params;

  return {
    subject: 'Подтверждение регистрации в Linker',

    text: [
      'Подтвердите регистрацию в Linker.',
      `Ваш код: ${code}`,
      `Код действует ${expiresInMinutes} минут.`,
      'Если вы не запрашивали регистрацию, проигнорируйте письмо.',
    ].join('\n\n'),

    html: `
      <!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Подтверждение регистрации</title>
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
                        Подтвердите регистрацию
                      </h1>

                      <p style="margin:0 0 24px;font-size:16px;line-height:24px;">
                        Введите этот код в Linker:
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
                        Если вы не запрашивали регистрацию, просто проигнорируйте это письмо.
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
