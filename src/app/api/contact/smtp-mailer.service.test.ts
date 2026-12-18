import { deepEqual, equal, rejects } from 'node:assert/strict'
import { createTransport } from 'nodemailer'
import { afterEach, beforeEach, test, vi } from 'vitest'

import { ConfigService } from '../config.service'
import { SmtpMailerService } from './smtp-mailer.service'

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }))

vi.mock('nodemailer', () => ({ createTransport: vi.fn(() => ({ sendMail })) }))

const env = {
  SMTP_HOST: 'smtp.example.test',
  SMTP_PORT: '587',
  SMTP_SECURE: 'false',
  SMTP_REQUIRE_TLS: 'true',
  SMTP_USER: 'login@example.test',
  SMTP_PASS: 'app-password',
  SMTP_FROM: 'sender@example.test',
  SMTP_TO: 'to@example.test',
}
const message = { name: 'Ann Example', email: 'ann@example.test', message: 'Hello, I have a role for you.' }
const mailer = new SmtpMailerService(new ConfigService())

beforeEach(() => {
  vi.clearAllMocks()
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

test('the mail goes through the configured server and a reply goes to the visitor', async () => {
  await mailer.sendEmail(message)

  deepEqual(vi.mocked(createTransport).mock.calls, [
    [
      {
        host: 'smtp.example.test',
        port: '587',
        secure: false,
        requireTLS: true,
        auth: { user: 'login@example.test', pass: 'app-password' },
        connectionTimeout: 5_000,
        greetingTimeout: 5_000,
        socketTimeout: 5_000,
      },
    ],
  ])
  deepEqual(sendMail.mock.calls, [
    [
      {
        from: 'sender@example.test',
        to: 'to@example.test',
        replyTo: { name: 'Ann Example', address: 'ann@example.test' },
        subject: 'Portfolio: message from Ann Example',
        text: 'Name: Ann Example; Email: ann@example.test\n\nHello, I have a role for you.',
      },
    ],
  ])
})

test('a missing variable rejects and nothing is mailed', async () => {
  vi.stubEnv('SMTP_TO', undefined)

  await rejects(mailer.sendEmail(message), /SMTP_TO is not set/)
  equal(sendMail.mock.calls.length, 0)
})
