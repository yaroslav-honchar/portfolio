import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { coffeeRushAt, coffeeRushChanges, coffeeRushMs } from './coffeeRush'

const keystrokeMs = [6, 85, 391, 457, 531, 614, 680, 774, 1127, 1415, 1498, 1567, 1668, 1764, 1861]

const frames = coffeeRushChanges.map((ms) => ({ ms, frame: coffeeRushAt(ms) }))
const monitor = frames.filter(({ ms }) => ms < coffeeRushMs)
const steamSteps = frames.filter(({ ms }) => ms % 110 === 0)

test('each key press and new code line falls on a keystroke of the typing recording, one press per keystroke', () => {
  const presses = monitor.filter(({ frame }, index) => frame!.key >= 0 && (monitor[index - 1]?.frame!.key ?? -1) !== frame!.key)
  const newLines = monitor.filter(({ frame }, index) => frame!.code && frame!.code.line !== monitor[index - 1]?.frame!.code?.line)

  deepEqual(presses.map(({ ms }) => ms), keystrokeMs)
  deepEqual(newLines.map(({ ms }) => ms), [0, ...keystrokeMs], 'the first line shows at the start, then one per keystroke')
  ok(presses.every(({ frame }, index) => frame!.key !== presses[index - 1]?.frame!.key), 'a new key at every keystroke')
})

test('the code runs up with a blinking cursor, then the done mark holds until the monitor part ends', () => {
  const typing = monitor.filter(({ frame }) => frame!.code)
  const done = monitor.slice(typing.length)

  ok(typing.some(({ frame }) => frame!.code!.isCursorOn) && typing.some(({ frame }) => !frame!.code!.isCursorOn))
  ok(done.length > 0 && done.every(({ frame }) => frame!.face === 'check' && frame!.key === -1 && frame!.code === null))
  ok(done[0].ms > keystrokeMs.at(-1)!, 'the done mark comes after the last keystroke')
  ok(coffeeRushMs >= 2000 && coffeeRushMs <= 3000, `${coffeeRushMs} ms`)
  equal(coffeeRushAt(-1), null)
})

test('the steam puffs rise one cell a steam step from the mug', () => {
  ok(monitor.every(({ frame }) => frame!.steam.some((rise) => rise !== null)))
  deepEqual(coffeeRushAt(0)!.steam, [0, null, null], 'the first puff starts at the mug')

  for (const [step, { frame }] of steamSteps.entries())
    frame?.steam.forEach((rise, column) => {
      const before = steamSteps[step - 1]?.frame?.steam[column]

      if (rise !== null && rise > 0) equal(before, rise - 1, `step ${step}, column ${column}`)
    })
})

test('after the monitor the steam tail only lets the puffs in the air rise out, then the rush ends empty', () => {
  const tail = frames.filter(({ ms, frame }) => ms >= coffeeRushMs && frame)

  ok(tail.length > 0)
  ok(tail.every(({ frame }) => frame!.code === null && frame!.face === null && frame!.key === -1), 'steam only')
  ok(tail.every(({ frame }) => frame!.steam.every((rise) => rise !== 0)), 'no new puffs')
  equal(frames.at(-1)!.frame, null, 'the last change ends the rush')
  ok(frames.slice(0, -1).every(({ frame }) => frame), 'nothing ends it earlier')
  ok(coffeeRushChanges.every((ms, index) => index === 0 || ms > coffeeRushChanges[index - 1]), 'in order, no repeats')
})
