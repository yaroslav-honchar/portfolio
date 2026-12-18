import { vi } from 'vitest'

import { soundNotes } from './sound'

export const stubAudio = () => {
  const calls: string[] = []
  let created = 0
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }

  class FakeAudioContext {
    state = 'running'
    currentTime = 0
    constructor() {
      created++
    }

    createGain() {
      return { gain: param, connect() {}, disconnect() {} }
    }

    createOscillator() {
      let name: string | undefined

      return {
        frequency: {
          ...param,
          setValueAtTime(from: number) {
            name = Object.entries(soundNotes).find(([, notes]) => notes[0].from === from)?.[0]
          },
        },
        connect: (node: unknown) => node,
        start: () => name && calls.push(`play ${name}`),
        stop: (at?: number) => name && at === undefined && calls.push(`cut ${name}`),
      }
    }

    async resume() {
      this.state = 'running'
      calls.push('active')
    }

    async suspend() {
      this.state = 'suspended'
      calls.push('asleep')
    }

    async close() {
      calls.push('close')
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext)

  return { calls, created: () => created }
}
