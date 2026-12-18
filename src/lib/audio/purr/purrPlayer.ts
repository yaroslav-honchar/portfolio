// Never call `createOscillator` here: the build test finds the lazily loaded game sound by it.
import type { LevelPoint, PurrOutput } from './purrSession'

import { createAudioContext, createRecording, fetchRecording } from '../webAudio'

export const purrRecordingUrl = '/sounds/purr.mp3'

const stopMarginSeconds = 0.05

export const createWebAudioPurr = (download = () => fetchRecording(purrRecordingUrl), now: () => number = () => performance.now()): PurrOutput => {
  const context = createAudioContext()
  const recording = createRecording(context, download)
  let playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null

  const audioTimeOf = (atMs: number) => context.currentTime + Math.max(0, atMs - now()) / 1000

  const follow = (current: { source: AudioBufferSourceNode; gain: GainNode }, levels: readonly LevelPoint[]) => {
    const [first, ...rest] = levels
    const gain = current.gain.gain
    const startAt = audioTimeOf(first.atMs)

    gain.cancelScheduledValues(startAt)
    gain.setValueAtTime(first.level, startAt)
    for (const point of rest) gain.linearRampToValueAtTime(point.level, audioTimeOf(point.atMs))
    // A later `stop` replaces the earlier one.
    current.source.stop(audioTimeOf(levels[levels.length - 1].atMs) + stopMarginSeconds)
  }

  return {
    isReady: () => recording.buffer() !== null && context.state === 'running',
    prepare() {
      // Resume at every call: the browser may leave an earlier resume pending for ever.
      const resumed = context.state === 'running' ? Promise.resolve() : context.resume()

      return Promise.all([resumed, recording.load()]).then(() => {
        if (context.state !== 'running') throw new Error('audio is not running')
      })
    },
    play(offsetSeconds, levels) {
      const buffer = recording.buffer()

      if (!buffer) return
      playing?.source.stop()
      const source = context.createBufferSource()

      source.buffer = buffer
      const gain = context.createGain()

      // Otherwise the first frame plays at full level.
      gain.gain.value = 0
      source.connect(gain).connect(context.destination)
      const current = { source, gain }

      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        if (playing === current) playing = null
      }

      source.start(context.currentTime, offsetSeconds)
      follow(current, levels)
      playing = current
    },
    shape(levels) {
      if (playing) follow(playing, levels)
    },
    close() {
      context.close().catch(() => {
        // Already closed.
      })
    },
  }
}
