import { isSoundOn, subscribeToSound } from '@/lib/sound'

import { createAudioContext, createRecording } from './webAudio'

// Later than this after the press, the sound has lost its cause: it stays silent.
const latestStartMs = 1000

type ShortSoundOptions = {
  now?: () => number
  // Starts late at the time already elapsed since the press, to stay on what the press drew; silent once past its end.
  catchesUp?: boolean
}

export type ShortSound = {
  play(): void
  dispose(): void
}

const stayQuiet = () => {
  // A browser that cannot play the recording stays silent.
}

// A recording played whole on a press: made and downloaded at the first press with sound on.
export const createShortSound = (download: () => Promise<ArrayBuffer>, { now = () => performance.now(), catchesUp = false }: ShortSoundOptions = {}): ShortSound => {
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

  const start = (context: AudioContext, buffer: AudioBuffer, pressedAt: number) => {
    if (isDisposed || !isSoundOn()) return
    const lateMs = now() - pressedAt
    const offset = catchesUp ? lateMs / 1000 : 0

    if (catchesUp ? offset >= buffer.duration : lateMs > latestStartMs) return
    stop()
    const source = context.createBufferSource()

    source.buffer = buffer
    source.connect(context.destination)

    source.onended = () => {
      source.disconnect()
      if (playing === source) playing = null
    }

    source.start(0, offset)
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
          .then(([buffer]) => start(context, buffer, pressedAt))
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
