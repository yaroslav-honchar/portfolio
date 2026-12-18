import { deepEqual, doesNotThrow, equal } from 'node:assert/strict'
import { afterEach, beforeEach, test, vi } from 'vitest'

import { setSoundOn } from '@/lib/sound'

import { createPlantSound } from './plantSound'
import { createTypingSound } from './typingSound'

const stubAudio = (options: { refusesDecode?: boolean } = {}) => {
  const log = { contexts: 0, resumed: 0, closed: 0, decoded: 0, starts: 0, stops: 0, offsets: [] as number[] }

  class FakeContext {
    state: AudioContextState = 'suspended'
    destination = {}
    constructor() {
      log.contexts++
    }
    decodeAudioData() {
      log.decoded++
      return options.refusesDecode ? Promise.reject(new Error('unsupported')) : Promise.resolve({ duration: 1.7 })
    }
    createBufferSource() {
      return {
        buffer: null,
        onended: null,
        connect: (node: unknown) => node,
        disconnect() {},
        start: (_when: number, offset: number) => {
          log.starts++
          log.offsets.push(offset)
        },
        stop: () => void log.stops++,
      }
    }
    resume() {
      log.resumed++
      this.state = 'running'
      return Promise.resolve()
    }
    close() {
      log.closed++
      return Promise.resolve()
    }
  }

  vi.stubGlobal('AudioContext', FakeContext)
  return log
}

const settled = () => new Promise((resolve) => setImmediate(resolve))

const downloads = (first: () => Promise<ArrayBuffer> = () => Promise.resolve(new ArrayBuffer(8))) => {
  const counter = { count: 0 }

  const download = () => {
    counter.count++
    return counter.count === 1 ? first() : Promise.resolve(new ArrayBuffer(8))
  }

  return Object.assign(counter, { download })
}

const audioSession = { type: 'auto' }

beforeEach(() => {
  audioSession.type = 'auto'
  vi.stubGlobal('localStorage', undefined)
  vi.stubGlobal('navigator', { audioSession })
  setSoundOn(true)
})

afterEach(() => {
  setSoundOn(true)
  vi.unstubAllGlobals()
})

test('nothing is made or downloaded before the first press; it downloads once and asks WebKit to play it as media', async () => {
  const log = stubAudio()
  const loads = downloads()
  const sound = createPlantSound(loads.download)

  deepEqual([log.contexts, loads.count], [0, 0])
  sound.play()
  equal(audioSession.type, 'playback')
  await settled()
  sound.play()
  await settled()
  deepEqual({ contexts: log.contexts, downloads: loads.count, decoded: log.decoded, resumed: log.resumed }, { contexts: 1, downloads: 1, decoded: 1, resumed: 1 })
})

test('a quick second press restarts the sound instead of stacking it', async () => {
  const log = stubAudio()
  const sound = createPlantSound(downloads().download)

  sound.play()
  await settled()
  sound.play()
  await settled()
  deepEqual({ starts: log.starts, stops: log.stops }, { starts: 2, stops: 1 })
})

test('with sound off a press makes nothing; turning sound off stops a playing sound', async () => {
  const log = stubAudio()
  const sound = createPlantSound(downloads().download)

  setSoundOn(false)
  sound.play()
  await settled()
  deepEqual([log.contexts, log.starts], [0, 0])

  setSoundOn(true)
  sound.play()
  await settled()
  setSoundOn(false)
  deepEqual([log.starts, log.stops], [1, 1])
})

test('sound turned off while the recording downloads plays nothing', async () => {
  const log = stubAudio()
  const sound = createPlantSound(downloads().download)

  sound.play()
  setSoundOn(false)
  await settled()
  equal(log.starts, 0)
})

test('a sound that would start more than a second after its press stays silent; a press after that plays at once', async () => {
  const log = stubAudio()
  let now = 0

  let finishDownload = () => {}

  const loads = downloads(() => new Promise((resolve) => (finishDownload = () => resolve(new ArrayBuffer(8)))))
  const sound = createPlantSound(loads.download, () => now)

  sound.play()
  now = 1001
  finishDownload()
  await settled()
  equal(log.starts, 0)

  sound.play()
  await settled()
  equal(log.starts, 1)
})

test('a late typing sound starts at the time elapsed since its press; past its end it stays silent', async () => {
  const log = stubAudio()
  let now = 0

  let finishDownload = () => {}

  const sound = createTypingSound(() => new Promise((resolve) => (finishDownload = () => resolve(new ArrayBuffer(8)))), () => now)

  sound.play()
  now = 1200
  finishDownload()
  await settled()
  deepEqual(log.offsets, [1.2])

  sound.play()
  now = 1200 + 1700
  await settled()
  deepEqual(log.offsets, [1.2])
})

test('a plant sound on time starts from its beginning', async () => {
  const log = stubAudio()
  const sound = createPlantSound(downloads().download)

  sound.play()
  await settled()
  deepEqual(log.offsets, [0])
})

test('a failed download stays silent and the next press tries again', async () => {
  const log = stubAudio()
  const loads = downloads(() => Promise.reject(new Error('offline')))
  const sound = createPlantSound(loads.download)

  sound.play()
  await settled()
  equal(log.starts, 0)
  sound.play()
  await settled()
  deepEqual([loads.count, log.starts], [2, 1])
})

test('a recording the browser cannot decode, or a browser without Web Audio, stays silent and never throws', async () => {
  const log = stubAudio({ refusesDecode: true })
  const sound = createPlantSound(downloads().download)

  sound.play()
  await settled()
  equal(log.starts, 0)

  vi.stubGlobal('AudioContext', undefined)
  doesNotThrow(() => createPlantSound(downloads().download).play())
})

test('dispose stops the sound and closes the audio; a later press plays nothing', async () => {
  const log = stubAudio()
  const sound = createPlantSound(downloads().download)

  sound.play()
  await settled()
  sound.dispose()
  sound.play()
  await settled()
  deepEqual({ starts: log.starts, stops: log.stops, closed: log.closed, contexts: log.contexts }, { starts: 1, stops: 1, closed: 1, contexts: 1 })
})
