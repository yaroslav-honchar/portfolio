import { isSoundOn, subscribeToSound } from '@/lib/sound'

import { createAudioContext, createRecording } from './webAudio'

// Later than this after the press, the sound has lost its cause: it stays silent.
const latestStartMs = 1000

export type ShortSound = {
  play(): void
  dispose(): void
}

const stayQuiet = () => {
  // A browser that cannot play the recording stays silent.
}

// A recording played whole on a press: made and downloaded at the first press with sound on.
export const createShortSound = (download: () => Promise<ArrayBuffer>, now: () => number = () => performance.now()): ShortSound => {
  let device: { context: AudioContext; recording: ReturnType<typeof createRecording> } | null = null
  let playing: AudioBufferSourceNode | null = null
  let isDisposed = false

  const stop = () => {
    playing?.stop()
    playing = null
  }

  const unsubscribe = subscribeToSound(() => {
    if (!isSoundOn()) stop()
  })

  const start = (context: AudioContext, buffer: AudioBuffer) => {
    if (isDisposed || !isSoundOn()) return
    stop()
    const source = context.createBufferSource()

    source.buffer = buffer
    source.connect(context.destination)

    source.onended = () => {
      source.disconnect()
      if (playing === source) playing = null
    }

    source.start()
    playing = source
  }

  const deviceNow = () => {
    if (device) return device
    const context = createAudioContext()

    device = { context, recording: createRecording(context, download) }
    return device
  }

  return {
    play() {
      if (isDisposed || !isSoundOn()) return
      const pressedAt = now()

      try {
        const { context, recording } = deviceNow()
        // Resume at every press: the browser may leave an earlier resume pending for ever.
        const resumed = context.state === 'running' ? Promise.resolve() : context.resume()

        Promise.all([recording.load(), resumed])
          .then(([buffer]) => {
            if (now() - pressedAt <= latestStartMs) start(context, buffer)
          })
          .catch(stayQuiet)
      } catch {
        // No Web Audio in this browser: the press stays silent.
      }
    },
    dispose() {
      isDisposed = true
      unsubscribe()
      stop()
      device?.context.close().catch(stayQuiet)
      device = null
    },
  }
}
