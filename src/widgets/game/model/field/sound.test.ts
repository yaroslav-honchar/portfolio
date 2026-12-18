import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import type { GameState, Phase } from './Game'

import { createRun, obstacleBox, rules, stepRun, type Run } from './core'
import { soundNotes, soundsBetween, type SoundName } from './sound'
import { technologies } from './tech'

const tick = 1 / 60
const nothing = { jump: false, duck: false }
const at = (phase: Phase, run: Run): GameState => ({ phase, run, best: 0 })
const running = (run: Run) => at('running', run)

const started = stepRun(createRun(3), nothing, tick)

const frame = (run: Run, input = nothing) => {
  const next = stepRun(run, input, tick)

  return at(next.isOver ? 'over' : 'running', next)
}

const withLogoOnCat = (run: Run): Run => ({
  ...run,
  logos: [{ technology: technologies[0], box: { x: rules.catX, y: 0.1, width: rules.logoSize, height: rules.logoSize } }],
})
const withObstacleOnCat = (run: Run): Run => ({
  ...run,
  obstacles: [{ kind: 'failing-test', box: obstacleBox('failing-test', rules.catX, run.speed) }],
})

test('a jump that starts plays the jump sound once', () => {
  const jumped = frame(started, { jump: true, duck: false })

  equal(jumped.run.cat.pose, 'jump')
  deepEqual(soundsBetween(running(started), jumped), ['jump'])
  deepEqual(soundsBetween(jumped, frame(jumped.run, { jump: true, duck: false })), [])
})

test('a logo picked up plays the pick-up sound', () => {
  const picked = frame(withLogoOnCat(started))

  equal(picked.run.collected.length, 1)
  deepEqual(soundsBetween(running(withLogoOnCat(started)), picked), ['pickUp'])
})

test('the crash plays alone, once', () => {
  const crashing = withLogoOnCat(withObstacleOnCat(started))
  const crashed = frame(crashing, { jump: true, duck: false })

  equal(crashed.phase, 'over')
  deepEqual(soundsBetween(running(crashing), crashed), ['crash'])
  deepEqual(soundsBetween(crashed, crashed), [])
})

test('start, restart, pause, reset, redraw and ducking make no sound', () => {
  const fresh = createRun(5)
  const over = at('over', { ...started, isOver: true })
  const ducked = frame(started, { jump: false, duck: true })

  equal(ducked.run.cat.pose, 'duck')
  const silent: [GameState, GameState][] = [
    [at('ready', createRun(0)), running(fresh)],
    [over, running(fresh)],
    [at('paused', started), running(started)],
    [running(started), at('paused', started)],
    [running(started), at('ready', createRun(0))],
    [running(started), running(started)],
    [running(started), ducked],
  ]

  for (const [previous, next] of silent) deepEqual(soundsBetween(previous, next), [], `${previous.phase} → ${next.phase}`)
})

test('each sound is short, quiet and distinct', () => {
  const sounds = Object.keys(soundNotes) as SoundName[]

  deepEqual(sounds.sort(), ['crash', 'jump', 'pickUp'])

  for (const sound of sounds) {
    const notes = soundNotes[sound]

    ok(notes.length > 0)
    ok(Math.max(...notes.map((note) => note.start + note.duration)) <= 0.3, `${sound} is too long`)
    for (const note of notes) ok(note.volume > 0 && note.volume <= 0.15, `${sound} is too loud`)
  }

  const shapes = sounds.map((sound) => JSON.stringify(soundNotes[sound]))

  equal(new Set(shapes).size, sounds.length)
})
