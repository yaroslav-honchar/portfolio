import 'server-only'
import { createTransport } from 'nodemailer'

import type { ContactMessage } from '@/contracts/contact.schema'

import type { ConfigService } from '../config.service'

const SMTP_TIMEOUT_MS = 5_000

export class SmtpMailerService {
  constructor(private readonly configService: ConfigService) {}

  async sendEmail({ name, email, message }: ContactMessage): Promise<void> {
    await this.createTransport().sendMail({
      from: this.configService.getOrThrow('SMTP_FROM'),
      to: this.configService.getOrThrow('SMTP_TO'),
      replyTo: { name, address: email },
      subject: `Portfolio: message from ${name}`,
      text: `Name: ${name}; Email: ${email}\n\n${message}`,
    })
  }

  private createTransport() {
    return createTransport({
      host: this.configService.getOrThrow('SMTP_HOST'),
      port: this.configService.getOrThrow('SMTP_PORT'),
      secure: this.configService.getOrThrow('SMTP_SECURE') === 'true',
      requireTLS: this.configService.get('SMTP_REQUIRE_TLS') === 'true',
      auth: {
        user: this.configService.getOrThrow('SMTP_USER'),
        pass: this.configService.getOrThrow('SMTP_PASS'),
      },
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
    })
  }
}
