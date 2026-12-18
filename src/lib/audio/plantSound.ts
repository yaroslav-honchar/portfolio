import { isSoundOn, subscribeToSound } from '@/lib/sound'

import { createAudioContext, createRecording, fetchRecording } from './webAudio'

const plantRecordingUrl = '/sounds/harp-boing.m4a'

// Later than this after the press, the boing has lost its cause: it stays silent.
const latestStartMs = 1000

export type PlantSound = {
  play(): void
  dispose(): void
}

const stayQuiet = () => {
  // A browser that cannot play the recording leaves the plant silent.
}

export const createPlantSound = (download = () => fetchRecording(plantRecordingUrl), now: () => number = () => performance.now()): PlantSound => {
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
        // No Web Audio in this browser: the plant only wiggles.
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
