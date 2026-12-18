import { equal, notEqual, ok } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import { BulbMotion, clickSlop } from './BulbMotion'
import { atRest, swingRules } from './bulbSwing'

const reach = 72

afterEach(() => {
  vi.unstubAllGlobals()
})

const stubFrames = () => {
  const callbacks = new Map<number, (now: number) => void>()
  let next = 1
  let now = 0

  vi.stubGlobal('requestAnimationFrame', (callback: (now: number) => void) => (callbacks.set(next, callback), next++))
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => void callbacks.delete(handle))

  return {
    pending: () => callbacks.size,
    flush(frames = 2000) {
      let ran = 0

      while (callbacks.size && ran < frames) {
        const [handle, callback] = callbacks.entries().next().value!

        callbacks.delete(handle)
        now += 1000 / 60
        callback(now)
        ran++
      }

      return ran
    },
  }
}

const setup = () => {
  const time = stubFrames()
  const painted: number[] = []
  const motion = new BulbMotion((angle) => painted.push(angle))

  return { time, painted, motion }
}

test('a push swings the bulb and the frames stop once it rests', () => {
  const { time, painted, motion } = setup()

  equal(time.pending(), 0, 'no frames before anything happens')
  motion.push(1)
  const frames = time.flush()

  ok(frames > 60 && frames < 4 * 60 + 5, `${frames} frames`)
  ok(Math.max(...painted) > 0.3 && Math.min(...painted) < 0)
  equal(motion.swing(), atRest)
  equal(painted.at(-1), 0)
  equal(time.pending(), 0, 'no work at rest')
})

test('a press without moving, or moving within the slop, is a click', () => {
  for (const [isTouch, wobble] of [[false, clickSlop.other - 1], [true, clickSlop.touch - 1]] as const) {
    const { time, motion } = setup()

    motion.press(1, 100, 20)
    motion.move(1, 100 + wobble * 0.6, 20 + wobble * 0.6, 10, isTouch, reach)
    motion.release(1)
    equal(motion.isSwitchClick(1), true)
    equal(time.pending(), 0, 'a click alone does not swing — the switch it makes does')
  }
})

test('a sideways drag moves the bulb with the pointer inside its range, then it swings to rest; the click after it is not a switch', () => {
  const { time, painted, motion } = setup()

  motion.press(1, 100, 20)
  motion.move(1, 118, 22, 0, false, reach)
  equal(motion.swing().angle, 18 / reach)
  motion.move(1, 400, 22, 16, false, reach)
  equal(motion.swing().angle, swingRules.maxAngle, 'held at the largest angle')
  equal(time.pending(), 0, 'no frames while held')
  motion.release(1)
  equal(motion.isSwitchClick(1), false)
  time.flush()
  ok(Math.min(...painted) < 0, 'swings back past rest')
  equal(motion.swing(), atRest)
  equal(motion.isSwitchClick(1), true, 'only the one click after the drag is skipped')
})

test('a mostly vertical move is neither a drag nor a click', () => {
  const { time, motion } = setup()

  motion.press(1, 100, 20)
  motion.move(1, 104, 60, 0, true, reach)
  equal(motion.swing(), atRest)
  motion.release(1)
  equal(time.pending(), 0)
  equal(motion.isSwitchClick(1), false)
})

test('keyboard and screen-reader clicks always switch, even right after a drag', () => {
  const { motion } = setup()

  motion.press(1, 0, 0)
  motion.move(1, 40, 0, 0, false, reach)
  motion.release(1)
  equal(motion.isSwitchClick(0), true)
})

test('a cancelled or abandoned drag lets the bulb go, and a later press works', () => {
  const { time, motion } = setup()

  motion.press(1, 0, 0)
  motion.move(1, 30, 0, 0, true, reach)
  motion.release(2)
  notEqual(motion.swing().angle, 0, 'another pointer does not end the press')
  motion.release()
  time.flush()
  equal(motion.swing(), atRest)
  motion.press(3, 0, 0)
  motion.move(3, 30, 0, 0, false, reach)
  ok(motion.swing().angle > 0)
})

test('the speed at release carries into the swing, within the largest angle', () => {
  const { time, painted, motion } = setup()

  motion.press(1, 0, 0)
  motion.move(1, 10, 0, 0, false, reach)
  motion.move(1, 30, 0, 16, false, reach)
  motion.release(1)
  time.flush()
  ok(Math.max(...painted) > 30 / reach, 'keeps going the way it was thrown')
  for (const angle of painted) ok(Math.abs(angle) <= swingRules.maxAngle + 1e-9)
})

test('repeated pushes while it swings stay within the largest angle and it still rests', () => {
  const { time, painted, motion } = setup()

  for (let i = 0; i < 12; i++) {
    motion.push(i % 2 ? 1 : -1)
    time.flush(7)
  }

  time.flush()
  for (const angle of painted) ok(Math.abs(angle) <= swingRules.maxAngle + 1e-9)
  equal(motion.swing(), atRest)
})

test('with reduced motion nothing swings: pushes and drags leave it at rest, and a swing under way stops', () => {
  const { time, painted, motion } = setup()

  motion.push(1)
  time.flush(10)
  motion.setReducedMotion(true)
  equal(motion.swing(), atRest)
  equal(painted.at(-1), 0)
  equal(time.pending(), 0)
  motion.push(-1)
  motion.press(1, 0, 0)
  motion.move(1, 50, 0, 0, false, reach)
  motion.release(1)
  equal(motion.swing(), atRest)
  equal(time.pending(), 0)
  equal(motion.isSwitchClick(1), false, 'a drag still does not switch')
  motion.setReducedMotion(false)
  motion.push(1)
  equal(time.pending(), 1)
})

test('dispose stops the frames', () => {
  const { time, motion } = setup()

  motion.push(1)
  motion.dispose()
  equal(time.pending(), 0)
})
