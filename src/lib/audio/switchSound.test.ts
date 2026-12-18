import { deepEqual, equal } from 'node:assert/strict'
import { afterEach, beforeEach, test, vi } from 'vitest'

import { setSoundOn } from '@/lib/sound'

import { createSwitchSound } from './switchSound'

const stubAudio = () => {
  const log = { contexts: 0, starts: 0, stops: 0 }

  class FakeContext {
    state: AudioContextState = 'running'
    destination = {}
    constructor() {
      log.contexts++
    }
    decodeAudioData() {
      return Promise.resolve({ duration: 0.2 })
    }
    createBufferSource() {
      return { buffer: null, onended: null, connect: (node: unknown) => node, disconnect() {}, start: () => void log.starts++, stop: () => void log.stops++ }
    }
    resume() {
      return Promise.resolve()
    }
    close() {
      return Promise.resolve()
    }
  }

  vi.stubGlobal('AudioContext', FakeContext)
  return log
}

const stubFetch = (isOk = true) => {
  const urls: string[] = []

  vi.stubGlobal('fetch', (url: string) => {
    urls.push(url)
    return Promise.resolve({ ok: isOk, status: isOk ? 200 : 404, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) })
  })
  return urls
}

const settled = () => new Promise((resolve) => setImmediate(resolve))

beforeEach(() => {
  vi.stubGlobal('localStorage', undefined)
  vi.stubGlobal('navigator', {})
  setSoundOn(true)
})

afterEach(() => {
  setSoundOn(true)
  vi.unstubAllGlobals()
})

test('the switch downloads its click only at the first play, once, and a fast second play restarts it', async () => {
  const log = stubAudio()
  const urls = stubFetch()
  const sound = createSwitchSound()

  deepEqual([log.contexts, urls.length], [0, 0])
  sound.play()
  await settled()
  sound.play()
  await settled()
  deepEqual({ urls, contexts: log.contexts, starts: log.starts, stops: log.stops }, { urls: ['/sounds/click-light-switch.m4a'], contexts: 1, starts: 2, stops: 1 })
  sound.dispose()
})

test('with sound off the switch makes and downloads nothing; a missing file stays silent', async () => {
  const log = stubAudio()
  const urls = stubFetch(false)
  const sound = createSwitchSound()

  setSoundOn(false)
  sound.play()
  await settled()
  deepEqual([log.contexts, urls.length], [0, 0])

  setSoundOn(true)
  sound.play()
  await settled()
  equal(log.starts, 0)
  sound.dispose()
})
