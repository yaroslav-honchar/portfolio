import { deepEqual, equal, ok } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'

import { post, type ContactSendError } from './useContactSend'

const request = { name: 'Ann', email: 'ann@example.test', message: 'Hello, I have a role for you.', [CONTACT_HONEYPOT_FIELD]: '' }

type Answer = () => Promise<Response>

const fakeFetch = (answer: Answer) => {
  const calls: [string, RequestInit][] = []

  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    calls.push([url, init])

    return answer()
  })

  return calls
}

const answering = (status: number, body = '{}') => () => Promise.resolve(new Response(body, { status }))

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a send posts the request as JSON to the contact route with a time limit, and 200 means sent', async () => {
  const calls = fakeFetch(answering(200))

  equal(await post(request), undefined)
  equal(calls.length, 1)
  equal(calls[0][0], '/api/contact')
  equal(calls[0][1].method, 'POST')
  deepEqual(calls[0][1].headers, { 'Content-Type': 'application/json' })
  deepEqual(JSON.parse(String(calls[0][1].body)), request)
  ok(calls[0][1].signal instanceof AbortSignal)
})

test('each other answer maps to the error the form shows', async () => {
  const cases: [Answer, ContactSendError][] = [
    [answering(429, '<html>Too Many Requests</html>'), { kind: 'too-many' }],
    [answering(400, '{"fields":["message","name"]}'), { kind: 'rejected', fields: ['name', 'message'] }],
    [answering(400, '{"fields":[]}'), { kind: 'failed' }],
    [answering(400, '{"fields":["<b>x</b>"]}'), { kind: 'failed' }],
    [answering(400, 'not json'), { kind: 'failed' }],
    [answering(413), { kind: 'failed' }],
    [answering(502), { kind: 'failed' }],
    [answering(503), { kind: 'failed' }],
    [answering(500, '<html>Internal Server Error</html>'), { kind: 'failed' }],
    [() => Promise.reject(new TypeError('Failed to fetch')), { kind: 'failed' }],
    [() => Promise.reject(new DOMException('timed out', 'TimeoutError')), { kind: 'failed' }],
  ]

  for (const [answer, error] of cases) {
    fakeFetch(answer)
    deepEqual(await post(request), error)
  }
})
