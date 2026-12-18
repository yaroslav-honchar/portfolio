import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { coffeeRushAt, coffeeRushStepMs, coffeeRushSteps } from './coffeeRush'

const frames = Array.from({ length: 60 }, (_, step) => coffeeRushAt(step)).filter((frame) => frame !== null)
const monitor = frames.slice(0, coffeeRushSteps)
const tail = frames.slice(coffeeRushSteps)

test('the monitor runs code up with a blinking cursor and typed keys, then shows a done mark', () => {
  const typing = monitor.filter(({ code }) => code)
  const done = monitor.slice(typing.length)

  deepEqual(typing.map(({ code }) => code!.line), typing.map((_, step) => step), 'one line up per step')
  ok(typing.some(({ code }) => code!.isCursorOn) && typing.some(({ code }) => !code!.isCursorOn))
  ok(typing.every(({ key }, step) => key >= 0 && key !== typing[step - 1]?.key), 'a new key every step')
  ok(done.length > 0 && done.every(({ face, key, code }) => face === 'check' && key === -1 && code === null))
  equal(coffeeRushAt(-1), null)
})

test('the steam puffs rise one cell a step from the mug', () => {
  ok(monitor.every(({ steam }) => steam.some((rise) => rise !== null)))
  deepEqual(monitor[0].steam, [0, null, null], 'the first puff starts at the mug')

  for (const [step, { steam }] of frames.entries())
    steam.forEach((rise, column) => {
      const before = frames[step - 1]?.steam[column]

      if (rise !== null && rise > 0) equal(before, rise - 1, `step ${step}, column ${column}`)
    })
})

test('after the monitor the steam tail only lets the puffs in the air rise out, then the rush ends empty', () => {
  ok(tail.length > 0)
  ok(tail.every(({ code, face, key }) => code === null && face === null && key === -1), 'steam only')
  ok(tail.every(({ steam }) => steam.every((rise) => rise !== 0)), 'no new puffs')
  ok(tail.at(-1)!.steam.some((rise) => rise !== null))
  equal(coffeeRushAt(frames.length), null)
})

test('the monitor part lasts about 1.5 to 2 s, and longer with reduced motion', () => {
  const ms = coffeeRushSteps * coffeeRushStepMs(false)

  ok(ms >= 1500 && ms <= 2000, `${ms} ms`)
  ok(coffeeRushStepMs(true) > coffeeRushStepMs(false))
})
