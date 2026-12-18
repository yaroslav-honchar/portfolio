import { deepEqual, doesNotThrow, equal } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import { readStored, removeStored, writeStored } from './storage'

afterEach(() => {
  vi.unstubAllGlobals()
})

const stubStorage = (name: 'localStorage' | 'sessionStorage', texts: Record<string, string> = {}) => {
  const items = new Map(Object.entries(texts))

  vi.stubGlobal(name, {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, text: string) => void items.set(key, text),
    removeItem: (key: string) => void items.delete(key),
  })
  return items
}

const fail = () => {
  throw new Error('SecurityError')
}

const parseDigit = (text: string) => (/^[1-9]$/.test(text) ? Number(text) : undefined)
const readDigit = () => readStored('local', 'digit', parseDigit, 5)

const assertNothingThrows = () => {
  equal(readDigit(), 5)
  doesNotThrow(() => writeStored('local', 'digit', '3'))
  doesNotThrow(() => removeStored('local', 'digit'))
}

test('a good stored text reads as its value; nothing stored, a refused text or a throwing parse reads as the fallback', () => {
  const items = stubStorage('localStorage')

  equal(readDigit(), 5)
  items.set('digit', '7')
  equal(readDigit(), 7)

  for (const refused of ['', '0', '12', 'seven', ' 7']) {
    items.set('digit', refused)
    equal(readDigit(), 5, JSON.stringify(refused))
  }

  items.set('json', '{')
  deepEqual(readStored<unknown>('local', 'json', JSON.parse, { n: 0 }), { n: 0 })
})

test('a write and a remove touch only their own key in their own area', () => {
  const local = stubStorage('localStorage', { other: 'kept' })
  const session = stubStorage('sessionStorage', { digit: '9' })

  writeStored('local', 'digit', '3')
  deepEqual(Object.fromEntries(local), { other: 'kept', digit: '3' })
  equal(readStored('session', 'digit', parseDigit, 5), 9)

  removeStored('local', 'digit')
  deepEqual(Object.fromEntries(local), { other: 'kept' })
  deepEqual(Object.fromEntries(session), { digit: '9' })
})

test('storage whose every method throws reads as the fallback and never throws', () => {
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail })
  assertNothingThrows()
})

test('storage that cannot even be looked up reads as the fallback and never throws', () => {
  // Stubbed first, so `unstubAllGlobals` puts the original back over the throwing getter.
  vi.stubGlobal('localStorage', undefined)
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: fail })
  assertNothingThrows()
})
