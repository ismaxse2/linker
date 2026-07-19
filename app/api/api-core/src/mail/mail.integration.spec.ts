import { beforeAll, describe, expect, it, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';

describe('MailService integration', () => {
  let service: MailService;

  beforeAll(async () => {
    const configService = {
      getOrThrow: jest.fn((key: string) => {
        const config: Record<string, string> = {
          MAIL_HOST: 'localhost',
          MAIL_PORT: '1025',
          MAIL_FROM: 'noreply@linker.local',
          MAIL_FROM_NAME: 'Linker',
        };

        return config[key];
      }),
    };

    service = new MailService(configService as unknown as ConfigService);

    await service.onModuleInit();
  });

  it('should send email to MailHog', async () => {
    await expect(
      service.sendMail({
        to: 'test@example.com',
        subject: 'Linker integration test',
        text: 'MailHog is working',
        html: '<h1>MailHog is working</h1>',
      }),
    ).resolves.toBeUndefined();
  });
});
