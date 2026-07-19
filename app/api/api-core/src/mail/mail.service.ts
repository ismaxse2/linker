import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

type SendMailOptions = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

@Injectable()
export class MailService implements OnModuleInit {
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.getOrThrow<string>('MAIL_HOST');

    const port = Number(this.configService.getOrThrow<string>('MAIL_PORT'));

    const fromName = this.configService.getOrThrow<string>('MAIL_FROM_NAME');

    const fromAddress = this.configService.getOrThrow<string>('MAIL_FROM');

    this.from = `"${fromName}" <${fromAddress}>`;

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: false,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.transporter.verify();
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  }
}
