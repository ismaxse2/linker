import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

import { MailService } from './mail.service';

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: {
    createTransport: jest.fn(),
  },
}));

describe('MailService', () => {
  let service: MailService;

  const transporterMock = {
    verify: jest.fn<() => Promise<boolean>>(),
    sendMail:
      jest.fn<
        (options: {
          from: string;
          to: string;
          subject: string;
          text: string;
          html: string;
        }) => Promise<unknown>
      >(),
  };

  const configServiceMock = {
    getOrThrow: jest.fn<(key: string) => string>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    configServiceMock.getOrThrow.mockImplementation((key: string) => {
      const config: Record<string, string> = {
        MAIL_HOST: 'localhost',
        MAIL_PORT: '1025',
        MAIL_FROM: 'noreply@linker.local',
        MAIL_FROM_NAME: 'Linker',
      };

      return config[key];
    });

    const createTransportMock = nodemailer.createTransport as jest.Mock;

    createTransportMock.mockReturnValue(transporterMock);

    service = new MailService(configServiceMock as unknown as ConfigService);
  });

  describe('constructor', () => {
    it('should create mail transporter with configured SMTP settings', () => {
      expect(nodemailer.createTransport).toHaveBeenCalledWith({
        host: 'localhost',
        port: 1025,
        secure: false,
      });
    });
  });

  describe('onModuleInit', () => {
    it('should verify SMTP connection', async () => {
      transporterMock.verify.mockResolvedValue(true);

      await service.onModuleInit();

      expect(transporterMock.verify).toHaveBeenCalledTimes(1);
    });
  });

  describe('sendMail', () => {
    it('should send email with configured sender', async () => {
      transporterMock.sendMail.mockResolvedValue({});

      await service.sendMail({
        to: 'user@example.com',
        subject: 'Verification code',
        text: 'Your code is 123456',
        html: '<p>Your code is <strong>123456</strong></p>',
      });

      expect(transporterMock.sendMail).toHaveBeenCalledWith({
        from: '"Linker" <noreply@linker.local>',
        to: 'user@example.com',
        subject: 'Verification code',
        text: 'Your code is 123456',
        html: '<p>Your code is <strong>123456</strong></p>',
      });
    });
  });
});
