import { deepEqual, equal, ok } from 'node:assert/strict'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'

import type { SmtpMailerService } from './smtp-mailer.service'

import { withExceptionFilter } from '../exception.filter'
import { CONTACT_BODY_MAX_BYTES, ContactController } from './contact.controller'

const valid = { name: 'Ann Example', email: 'ann@example.test', message: 'Hello, I have a role for you.', [CONTACT_HONEYPOT_FIELD]: '' }

const sendEmail = vi.fn<SmtpMailerService['sendEmail']>()
const handler = withExceptionFilter((request) => new ContactController({ sendEmail }).post(request))

// The server's own address differs from the host the browser addressed, as under `next start` or a proxy.
const serverUrl = 'http://localhost:3000/api/contact'
const sameSite = { host: 'site.test', origin: 'https://site.test' }

const post = async (body: unknown, headers: Record<string, string> = sameSite) => {
  const response = await handler(new Request(serverUrl, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }))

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

test('the host a proxy forwards is the one the Origin must match', async () => {
  const forwarded = { host: 'internal:3000', 'x-forwarded-host': 'site.test' }

  equal((await post(valid, { ...forwarded, origin: 'https://site.test' })).status, 200)
  equal((await post(valid, { ...forwarded, origin: 'http://internal:3000' })).status, 403)
})

test('a request from another host or port, or with no usable Origin, is refused and nothing is mailed', async () => {
  for (const origin of ['https://evil.example', 'https://site.test:8443', 'http://localhost:3000', 'null', 'not a url'])
    deepEqual(await post(valid, { host: sameSite.host, origin }), { status: 403, text: '{"success":false}' }, origin)

  deepEqual(await post(valid, { host: sameSite.host }), { status: 403, text: '{"success":false}' })
  equal(sendEmail.mock.calls.length, 0)
})

test('the longest valid message fits the body limit', async () => {
  const widest = '\u0001'
  const longest = { name: widest.repeat(100), email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(56)}.test`, message: widest.repeat(5000), [CONTACT_HONEYPOT_FIELD]: '' }
  const body = JSON.stringify(longest)

  ok(new TextEncoder().encode(body).byteLength <= CONTACT_BODY_MAX_BYTES)
  equal(longest.email.length, 254)
  deepEqual(await post(body), { status: 200, text: '{"success":true}' })
})

test('a body at the limit is read, one byte more is refused and nothing is mailed', async () => {
  const json = JSON.stringify(valid)
  const atLimit = json + ' '.repeat(CONTACT_BODY_MAX_BYTES - json.length)

  deepEqual(await post(atLimit), { status: 200, text: '{"success":true}' })
  sendEmail.mockClear()

  deepEqual(await post(`${atLimit} `), { status: 413, text: '{"success":false}' })
  equal(sendEmail.mock.calls.length, 0)
})

test('a streamed body without Content-Length is counted and refused past the limit', async () => {
  const oversized = JSON.stringify({ ...valid, message: 'a'.repeat(CONTACT_BODY_MAX_BYTES) })
  const body = new Blob([oversized]).stream()
  const response = await handler(new Request(serverUrl, { method: 'POST', headers: sameSite, body, duplex: 'half' } as RequestInit))

  deepEqual({ status: response.status, text: await response.text() }, { status: 413, text: '{"success":false}' })
  equal(sendEmail.mock.calls.length, 0)
})

test('a Content-Length over the limit is refused at once', async () => {
  deepEqual(await post(valid, { ...sameSite, 'content-length': String(CONTACT_BODY_MAX_BYTES + 1) }), { status: 413, text: '{"success":false}' })
  equal(sendEmail.mock.calls.length, 0)
})
