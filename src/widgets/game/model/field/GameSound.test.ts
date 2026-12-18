import { deepEqual, equal } from 'node:assert/strict'
import { onTestFinished, test, vi } from 'vitest'

import { setSoundOn } from '@/lib/sound'

import type { GameState, Phase } from './Game'

import { createRun, stepRun, type Run } from './core'
import { GameSound } from './GameSound'
import { stubAudio } from './stubAudio'

vi.stubGlobal('localStorage', undefined)

const tick = 1 / 60
const nothing = { jump: false, duck: false }
const at = (phase: Phase, run: Run): GameState => ({ phase, run, best: 0 })
const running = (run: Run) => at('running', run)

const started = stepRun(createRun(3), nothing, tick)

const frame = (run: Run, input = nothing) => {
  const next = stepRun(run, input, tick)

  return at(next.isOver ? 'over' : 'running', next)
}

const soundStarting = (isOn: boolean) => {
  setSoundOn(isOn)
  const sound = new GameSound()

  onTestFinished(() => sound.dispose())
  return sound
}

const jumpFrames = () => [running(started), frame(started, { jump: true, duck: false })]

test('no output exists and nothing plays until a gesture while sound is on', () => {
  const audio = stubAudio()
  const sound = soundStarting(false)

  for (const state of jumpFrames()) sound.follow(state)
  sound.silence()
  sound.wake()
  equal(audio.created(), 0, 'a gesture while off makes nothing')
  setSoundOn(true)
  setSoundOn(true)
  for (const state of jumpFrames()) sound.follow(state)
  equal(audio.created(), 0, 'turning on outside a gesture (the field mounting with sound on) makes nothing')
  sound.wake()
  sound.wake()
  equal(audio.created(), 1, 'one device for the visit')
  deepEqual(audio.calls, ['active', 'active'])
})

test('with sound on from the start, the first gesture makes the device and the Run that follows sounds', () => {
  const audio = stubAudio()
  const sound = soundStarting(true)

  sound.wake()
  for (const state of jumpFrames()) sound.follow(state)
  deepEqual(audio.calls, ['active', 'play jump'])
})

test('a gesture wakes the device after the window closed', () => {
  const audio = stubAudio()
  const sound = soundStarting(false)

  setSoundOn(true)
  sound.wake()
  sound.silence()
  sound.wake()
  deepEqual(audio.calls, ['active', 'asleep', 'active'])
})

test('sounds play only while on, and turning off cuts what plays', () => {
  const audio = stubAudio()
  const sound = soundStarting(false)

  setSoundOn(true)
  sound.wake()
  for (const state of jumpFrames()) sound.follow(state)
  setSoundOn(false)
  for (const state of jumpFrames()) sound.follow(state)
  setSoundOn(true)
  equal(audio.created(), 1)
  deepEqual(audio.calls, ['active', 'play jump', 'cut jump', 'asleep', 'active'])
})

test('turning sound on mid-Run never plays what happened while it was off', () => {
  const audio = stubAudio()
  const sound = soundStarting(false)
  const [before, jumped] = jumpFrames()

  sound.follow(before)
  sound.follow(jumped)
  setSoundOn(true)
  sound.wake()
  sound.follow(jumped)
  deepEqual(audio.calls, ['active'])
})

test('silence cuts what plays, lets the device sleep and keeps sound on', () => {
  const audio = stubAudio()
  const sound = soundStarting(false)

  setSoundOn(true)
  sound.wake()
  for (const state of jumpFrames()) sound.follow(state)
  sound.silence()
  for (const state of jumpFrames()) sound.follow(state)
  sound.dispose()
  deepEqual(audio.calls, ['active', 'play jump', 'cut jump', 'asleep', 'active', 'play jump', 'close'])
})

test('after dispose a change of the Sound setting reaches nothing', () => {
  const audio = stubAudio()
  const sound = soundStarting(true)

  sound.wake()
  sound.dispose()
  setSoundOn(false)
  setSoundOn(true)
  deepEqual(audio.calls, ['active', 'close'])
})
