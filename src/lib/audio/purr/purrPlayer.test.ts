import { deepEqual, doesNotThrow, equal, ok, rejects } from 'node:assert/strict'
import { test, vi } from 'vitest'

import { setSoundOn } from '@/lib/sound'

import { createWebAudioPurr, purrRecordingUrl } from './purrPlayer'
import { createPurrSession } from './purrSession'

vi.stubGlobal('localStorage', undefined)
setSoundOn(true)

const fakeAudioContext = (options: { state: AudioContextState; refusesResume?: boolean }) => {
  const log = { contexts: 0, closed: 0, resumed: 0, decoded: 0, starts: [] as number[], stops: [] as number[], gain: [] as Array<[string, number, number]> }

  class FakeContext {
    state = options.state
    currentTime = 10
    destination = {}
    constructor() {
      log.contexts++
    }
    decodeAudioData() {
      log.decoded++
      return Promise.resolve({ duration: 8 })
    }
    createBufferSource() {
      let isStarted = false

      return {
        buffer: null,
        onended: null,
        connect: (node: unknown) => node,
        disconnect() {},
        start: (_when: number, offset: number) => {
          isStarted = true
          log.starts.push(offset)
        },
        stop: (when = 0) => {
          ok(isStarted, 'stop before start throws in browsers')
          log.stops.push(when)
        },
      }
    }
    createGain() {
      const record = (kind: string) => (value: number, at: number) => void log.gain.push([kind, value, at])

      return {
        gain: { value: 1, cancelScheduledValues: (at: number) => void log.gain.push(['cancel', 0, at]), setValueAtTime: record('set'), linearRampToValueAtTime: record('ramp') },
        connect: (node: unknown) => node,
        disconnect() {},
      }
    }
    resume() {
      log.resumed++
      if (options.refusesResume) return Promise.reject(new Error('not allowed'))
      this.state = 'running'
      return Promise.resolve()
    }
    close() {
      log.closed++
      return Promise.resolve()
    }
  }
  return { log, FakeContext }
}

const withAudioContext = async (FakeContext: unknown, run: () => void | Promise<void>) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')

  Object.defineProperty(globalThis, 'AudioContext', { value: FakeContext, configurable: true, writable: true })

  try {
    await run()
  } finally {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original)
    else delete (globalThis as { AudioContext?: unknown }).AudioContext
  }
}

test('the recording is served from public/sounds', () => {
  equal(purrRecordingUrl, '/sounds/purr.mp3')
})

test('nothing is downloaded before prepare; a prepared recording is downloaded and decoded once', async () => {
  const { log, FakeContext } = fakeAudioContext({ state: 'suspended' })
  let downloads = 0

  await withAudioContext(FakeContext, async () => {
    const output = createWebAudioPurr(() => {
      downloads++
      return Promise.resolve(new ArrayBuffer(8))
    })

    equal(downloads, 0)
    equal(output.isReady(), false)
    await output.prepare()
    await output.prepare()
    equal(output.isReady(), true)
  })
  deepEqual({ downloads, decoded: log.decoded, resumed: log.resumed }, { downloads: 1, decoded: 1, resumed: 1 })
})

test('a failed download rejects and the next prepare downloads again; a refused resume rejects', async () => {
  const { FakeContext } = fakeAudioContext({ state: 'running' })
  let downloads = 0

  await withAudioContext(FakeContext, async () => {
    const output = createWebAudioPurr(() => (++downloads === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(new ArrayBuffer(8))))

    await rejects(output.prepare(), /offline/)
    await output.prepare()
    equal(downloads, 2)
  })
  const refusing = fakeAudioContext({ state: 'suspended', refusesResume: true })

  await withAudioContext(refusing.FakeContext, async () => {
    const output = createWebAudioPurr(() => Promise.resolve(new ArrayBuffer(8)))

    await rejects(output.prepare())
    equal(output.isReady(), false)
  })
})

test('a play starts the recording at the offset, silent first, its gain ramping through the levels and stopping after them', async () => {
  const { log, FakeContext } = fakeAudioContext({ state: 'running' })
  const now = 1000

  await withAudioContext(FakeContext, async () => {
    const output = createWebAudioPurr(() => Promise.resolve(new ArrayBuffer(8)), () => now)

    await output.prepare()
    output.play(2.5, [
      { atMs: 1000, level: 0 },
      { atMs: 1250, level: 1 },
      { atMs: 3500, level: 0 },
    ])
  })
  deepEqual(log.starts, [2.5])
  deepEqual(log.gain, [
    ['cancel', 0, 10],
    ['set', 0, 10],
    ['ramp', 1, 10.25],
    ['ramp', 0, 12.5],
  ])
  ok(log.stops.at(-1)! > 12.5 && log.stops.at(-1)! < 12.6)
})

test('a shape re-ramps the playing source from now and moves its stop; a new play stops the old source', async () => {
  const { log, FakeContext } = fakeAudioContext({ state: 'running' })
  let now = 0

  await withAudioContext(FakeContext, async () => {
    const output = createWebAudioPurr(() => Promise.resolve(new ArrayBuffer(8)), () => now)

    output.shape([{ atMs: 0, level: 1 }])
    deepEqual(log.gain, [], 'nothing plays: nothing to shape')
    await output.prepare()
    output.play(0, [{ atMs: 0, level: 0 }, { atMs: 2500, level: 0 }])
    now = 0
    output.shape([{ atMs: 0, level: 0.5 }, { atMs: 4000, level: 0 }])
    deepEqual(log.gain.slice(-3), [['cancel', 0, 10], ['set', 0.5, 10], ['ramp', 0, 14]])
    equal(log.starts.length, 1, 'the same source plays on')
    ok(log.stops.at(-1)! > 14)
    output.play(1, [{ atMs: 0, level: 0 }, { atMs: 100, level: 0 }])
    equal(log.stops.at(-2), 0, 'the old source stops at once')
    deepEqual(log.starts, [0, 1])
  })
})

test('through the session: the first click with sound on makes one context and one download, later clicks none', async () => {
  const { log, FakeContext } = fakeAudioContext({ state: 'suspended' })
  let downloads = 0
  let now = 0

  await withAudioContext(FakeContext, async () => {
    const session = createPurrSession({
      createOutput: () =>
        createWebAudioPurr(() => {
          downloads++
          return Promise.resolve(new ArrayBuffer(8))
        }, () => now),
      now: () => now,
    })

    equal(log.contexts, 0, 'no audio before the first click')
    session.click()
    await new Promise((resolve) => setImmediate(resolve))
    deepEqual(log.starts, [0], 'purrs once the recording is ready')
    now = 5000
    session.click()
    now = 10_000
    session.click()
    session.dispose()
  })
  deepEqual({ contexts: log.contexts, downloads, closed: log.closed, starts: log.starts.length }, { contexts: 1, downloads: 1, closed: 1, starts: 3 })
})

test('a browser without Web Audio leaves the session silent and unbroken', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')

  delete (globalThis as { AudioContext?: unknown }).AudioContext

  try {
    let now = 0
    const session = createPurrSession({ createOutput: () => createWebAudioPurr(), now: () => now })

    doesNotThrow(() => session.click())
    now = 100
    doesNotThrow(() => session.click())
    equal(session.endsAt(), 2600)
  } finally {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original)
  }
})
