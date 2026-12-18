import { deepEqual, equal } from 'node:assert/strict'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'

import type { SmtpMailerService } from './smtp-mailer.service'

import { withExceptionFilter } from '../exception.filter'
import { ContactController } from './contact.controller'

const valid = { name: 'Ann Example', email: 'ann@example.test', message: 'Hello, I have a role for you.', [CONTACT_HONEYPOT_FIELD]: '' }

const sendEmail = vi.fn<SmtpMailerService['sendEmail']>()
const handler = withExceptionFilter((request) => new ContactController({ sendEmail }).post(request))

const post = async (body: unknown) => {
  const response = await handler(new Request('http://localhost/api/contact', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }))

  return { status: response.status, text: await response.text() }
}

beforeEach(() => {
  sendEmail.mockReset().mockResolvedValue()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

test('a valid message is mailed once, trimmed, and answered with success', async () => {
  deepEqual(await post({ ...valid, name: '  Ann  ', email: ' ann@example.test ', message: `\n ${valid.message} ` }), { status: 200, text: '{"success":true}' })
  deepEqual(sendEmail.mock.calls, [[{ name: 'Ann', email: 'ann@example.test', message: valid.message }]])
})

test('broken fields are answered with their names and nothing is mailed', async () => {
  deepEqual(await post({ ...valid, name: ' ', email: 'ann@' }), { status: 400, text: '{"success":false,"fields":["name","email"]}' })
  equal(sendEmail.mock.calls.length, 0)
})

test('a body that is not a JSON object is answered with an empty list and nothing is mailed', async () => {
  for (const body of ['{"name":', 'null', '[]', '"text"', '']) deepEqual(await post(body), { status: 400, text: '{"success":false,"fields":[]}' }, body)

  equal(sendEmail.mock.calls.length, 0)
})

test('a filled honeypot gets the answer of a sent message and nothing is mailed', async () => {
  const sent = await post(valid)

  sendEmail.mockClear()
  deepEqual(await post({ ...valid, [CONTACT_HONEYPOT_FIELD]: 'spam' }), sent)
  equal(sendEmail.mock.calls.length, 0)
})

test('a failed send is logged and answered without details', async () => {
  const error = new Error('535 auth failed for login@example.test')

  sendEmail.mockRejectedValue(error)

  deepEqual(await post(valid), { status: 500, text: '{"success":false}' })
  expect(console.error).toHaveBeenCalledWith('[ExceptionFilter]', error)
})
