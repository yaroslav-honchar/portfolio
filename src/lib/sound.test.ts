import { deepEqual, equal } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
})

const key = 'yh-sound'

const stubLocalStorage = (texts: Record<string, string> = {}) => {
  const items = new Map(Object.entries(texts))
  const getItem = vi.fn((name: string) => items.get(name) ?? null)

  vi.stubGlobal('localStorage', { getItem, setItem: (name: string, text: string) => void items.set(name, text) })
  return { items, getItem }
}

const newVisit = () => {
  vi.resetModules()
  return import('./sound')
}

test('sound is on unless a stored off says otherwise', async () => {
  stubLocalStorage()
  equal((await newVisit()).isSoundOn(), true)

  stubLocalStorage({ [key]: 'off' })
  equal((await newVisit()).isSoundOn(), false)

  for (const text of ['on', '', 'OFF', ' off', 'false', '0', '1', '{"off":true}', 'unset']) {
    stubLocalStorage({ [key]: text })
    equal((await newVisit()).isSoundOn(), true, JSON.stringify(text))
  }
})

test('storage is read once, on the first use and never at import', async () => {
  const { getItem } = stubLocalStorage({ [key]: 'off' })
  const { isSoundOn, setSoundOn } = await newVisit()

  equal(getItem.mock.calls.length, 0)
  setSoundOn(false)
  isSoundOn()
  equal(getItem.mock.calls.length, 1)
})

test('a switch is stored as on / off under yh-sound and read back by the next visit', async () => {
  const { items } = stubLocalStorage()

  ;(await newVisit()).setSoundOn(false)
  deepEqual(Object.fromEntries(items), { [key]: 'off' })

  const next = await newVisit()

  equal(next.isSoundOn(), false)
  next.setSoundOn(true)
  deepEqual(Object.fromEntries(items), { [key]: 'on' })
})

test('blocked storage starts on and every switch still works for the visit', async () => {
  vi.stubGlobal('localStorage', undefined)
  const { isSoundOn, setSoundOn } = await newVisit()

  equal(isSoundOn(), true)
  setSoundOn(false)
  equal(isSoundOn(), false)
  setSoundOn(true)
  equal(isSoundOn(), true)
})

test('every listener hears each real change until it unsubscribes', async () => {
  stubLocalStorage()
  const { isSoundOn, setSoundOn, subscribeToSound } = await newVisit()
  const seen: boolean[][] = [[], []]
  const unsubscribe = seen.map((log) => subscribeToSound(() => log.push(isSoundOn())))

  for (const next of [true, false, false, true]) setSoundOn(next)
  deepEqual(seen, [[false, true], [false, true]])

  unsubscribe[0]()
  setSoundOn(false)
  deepEqual(seen, [[false, true], [false, true, false]])
})
