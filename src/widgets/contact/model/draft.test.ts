import { deepEqual, doesNotThrow, equal } from 'node:assert/strict'
import { afterEach, beforeEach, test, vi } from 'vitest'

import { CONTACT_HONEYPOT_FIELD, CONTACT_MAX_LENGTH } from '@/contracts/contact.constants'

import { clearDraft, keepDraft, readDraft } from './draft'

const key = 'yh-contact-draft'
const typed = { name: ' Ann ', email: 'ann@example.test', message: 'Hello,\nI have a role for you.\n' }
const empty = { name: '', email: '', message: '' }

const items = new Map<string, string>()

beforeEach(() => {
  items.clear()
  vi.stubGlobal('sessionStorage', {
    getItem: (name: string) => items.get(name) ?? null,
    setItem: (name: string, text: string) => void items.set(name, text),
    removeItem: (name: string) => void items.delete(name),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const restoredFrom = (stored: string) => {
  items.set(key, stored)
  return readDraft()
}

test('a kept Draft restores exactly what was typed, untrimmed, until it is cleared', () => {
  deepEqual(readDraft(), empty)
  keepDraft(typed)
  deepEqual([...items.keys()], [key])
  deepEqual(readDraft(), typed)

  clearDraft()
  equal(items.size, 0)
  deepEqual(readDraft(), empty)
})

test('a Draft that is not a JSON object restores an empty form', () => {
  for (const stored of ['', '{', 'not json', 'null', '42', '"text"', '[]', JSON.stringify(['Ann', 'a@b.co', 'Hello'])]) deepEqual(restoredFrom(stored), empty, stored)
})

test('a field that is not text or is over its maximum is dropped; the rest restores', () => {
  deepEqual(restoredFrom(JSON.stringify({ name: 42, email: null, message: typed.message })), { ...empty, message: typed.message })

  for (const field of ['name', 'email', 'message'] as const) {
    deepEqual(restoredFrom(JSON.stringify({ ...typed, [field]: 'x'.repeat(CONTACT_MAX_LENGTH[field]) })), { ...typed, [field]: 'x'.repeat(CONTACT_MAX_LENGTH[field]) })
    deepEqual(restoredFrom(JSON.stringify({ ...typed, [field]: 'x'.repeat(CONTACT_MAX_LENGTH[field] + 1) })), { ...typed, [field]: '' }, field)
  }
})

test('the honeypot is never written and never restored', () => {
  const withHoneypot = { ...typed, [CONTACT_HONEYPOT_FIELD]: 'filled' }

  keepDraft(withHoneypot)
  deepEqual(Object.keys(JSON.parse(items.get(key)!)), ['name', 'email', 'message'])
  deepEqual(restoredFrom(JSON.stringify(withHoneypot)), typed)
})

test('blocked storage restores an empty form, and keeping or clearing a Draft does not throw', () => {
  vi.stubGlobal('sessionStorage', undefined)

  deepEqual(readDraft(), empty)
  doesNotThrow(() => keepDraft(typed))
  doesNotThrow(clearDraft)
})
