import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import type { Input } from '../field/core'

import { GameInput } from './GameInput'
import { tapClickMs, type TouchKeysDown } from './input'

const harness = (isRunning = true, isEnabled = () => true) => {
  const inert = { isInert: false }
  const starts: boolean[] = []
  const holds: Input[] = []
  const touchKeys: TouchKeysDown[] = []
  const game = { isRunning }
  const input = new GameInput(() => ({
    start() {
      starts.push(!game.isRunning)
      if (game.isRunning) return false
      game.isRunning = true
      return true
    },
    hold(next) {
      holds.push(next)
    },
  }), { isEnabled, onTouchKeys: (down) => touchKeys.push(down), areTouchKeysInert: () => inert.isInert })

  return {
    input,
    game,
    inert,
    starts,
    holds,
    held: () => holds.at(-1) ?? { jump: false, duck: false },
    touchKeys,
    looksDown: () => touchKeys.at(-1) ?? { jump: false, duck: false },
  }
}

const nothing = { jump: false, duck: false }

test('Space and ↑ start a Run that is not running, and the starting press holds nothing', () => {
  for (const key of [' ', 'ArrowUp']) {
    const game = harness(false)

    equal(game.input.keyDown(key, false), true)
    deepEqual(game.starts, [true])
    deepEqual(game.held(), nothing)
    game.input.keyUp(key)
    deepEqual(game.held(), nothing)
  }
})

test('during a Run, Space and ↑ hold jump until released, and ↓ holds duck', () => {
  const game = harness()

  game.input.keyDown(' ', false)
  deepEqual(game.held(), { jump: true, duck: false })
  game.input.keyUp(' ')
  deepEqual(game.held(), nothing)
  game.input.keyDown('ArrowUp', false)
  deepEqual(game.held(), { jump: true, duck: false })
  game.input.keyDown('ArrowDown', false)
  deepEqual(game.held(), { jump: true, duck: true })
  game.input.keyUp('ArrowUp')
  deepEqual(game.held(), { jump: false, duck: true })
  game.input.keyUp('ArrowDown')
  deepEqual(game.held(), nothing)
})

test('↓ never starts a Run', () => {
  const game = harness(false)

  game.input.keyDown('ArrowDown', false)
  deepEqual(game.starts, [])
})

test('key repeat is ignored: a held key presses once and one release clears it', () => {
  const game = harness(false)

  game.input.keyDown(' ', false)
  game.input.keyDown(' ', true)
  game.input.keyDown(' ', false) // some browsers repeat without the flag
  deepEqual(game.starts, [true])
  deepEqual(game.held(), nothing, 'the start press does not turn into a jump while held')
  game.input.keyUp(' ')
  game.input.keyDown(' ', false)
  deepEqual(game.held(), { jump: true, duck: false }, 'a fresh press during the Run jumps')
})

test('a starting press keeps a duck already held', () => {
  const game = harness(false)

  game.input.keyDown('ArrowDown', false)
  game.input.keyDown(' ', false)
  deepEqual(game.held(), { jump: false, duck: true })
})

test('Space and the arrow keys are the game\'s (no scrolling); other keys are left alone', () => {
  const game = harness()

  for (const key of [' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) equal(game.input.keyDown(key, true), true, key)
  for (const key of ['Escape', 'Tab', 'Enter', 'a']) equal(game.input.keyDown(key, false), false, key)
  deepEqual(game.holds, [], 'repeats and other keys hold nothing')
})

test('a tap anywhere on the field starts a Run that is not running', () => {
  for (const y of [10, 90]) {
    const game = harness(false)

    game.input.pointerDown(1, y, 100)
    deepEqual(game.starts, [true])
    deepEqual(game.held(), nothing)
  }
})

test('during a Run the upper half of the field holds jump and the lower half holds duck, while the touch lasts', () => {
  const game = harness()

  game.input.pointerDown(1, 49, 100)
  deepEqual(game.held(), { jump: true, duck: false })
  game.input.pointerUp(1)
  deepEqual(game.held(), nothing)
  game.input.pointerDown(2, 50, 100)
  deepEqual(game.held(), { jump: false, duck: true })
  game.input.pointerUp(2)
  deepEqual(game.held(), nothing)
})

test('a swipe down from the lower half of the field ducks at once, without a jump first', () => {
  const game = harness()

  game.input.pointerDown(1, 60, 100)
  deepEqual(game.holds, [{ jump: false, duck: true }], 'the first thing held is the duck')
  game.input.pointerUp(1)
  deepEqual(game.held(), nothing)
})

test('a swipe down from the upper half of the field is the jump it started as, with no second action', () => {
  const game = harness()

  game.input.pointerDown(1, 20, 100)
  deepEqual(game.holds, [{ jump: true, duck: false }], 'the jump is held at once, with no delay')
  game.input.pointerUp(1)
  deepEqual(game.holds, [{ jump: true, duck: false }, nothing], 'releasing ends the jump; nothing else was held')
})

test('keys and touches combine; releasing one keeps what the other holds', () => {
  const game = harness()

  game.input.keyDown('ArrowDown', false)
  game.input.pointerDown(1, 10, 100)
  game.input.pointerUp(1)
  deepEqual(game.held(), { jump: false, duck: true })
})

test('releaseAll forgets every held key and touch', () => {
  const game = harness()

  game.input.keyDown(' ', false)
  game.input.pointerDown(3, 90, 100)
  game.input.releaseAll()
  deepEqual(game.held(), nothing)
  game.input.keyDown(' ', false)
  deepEqual(game.held(), { jump: true, duck: false }, 'the released key presses again')
})

test('before the game has loaded, input does nothing but still claims the game keys', () => {
  const input = new GameInput(() => null, { isEnabled: () => true, onTouchKeys: () => {}, areTouchKeysInert: () => false })

  equal(input.keyDown(' ', false), true)
  input.pointerDown(1, 10, 100)
  input.pointerUp(1)
  input.releaseAll()
})

test('a release of a pointer that never went down, or went up twice, changes nothing', () => {
  const game = harness()

  game.input.pointerUp(7)
  deepEqual(game.holds, [])
  game.input.pointerDown(1, 20, 100)
  game.input.pointerUp(1)
  game.input.pointerUp(1)
  equal(game.holds.length, 2)
})

test('a cancelled touch is released like a lifted one, and the next touch works', () => {
  const game = harness()

  game.input.pointerDown(1, 80, 100)
  game.input.pointerUp(1)
  game.input.pointerDown(2, 20, 100)
  deepEqual(game.held(), { jump: true, duck: false })
})

test('input after releaseAll (the window closing) is not stuck: a later press of the same pointer holds again', () => {
  const game = harness()

  game.input.pointerDown(1, 80, 100)
  game.input.releaseAll()
  game.input.pointerUp(1)
  deepEqual(game.held(), nothing)
  game.input.pointerDown(1, 80, 100)
  deepEqual(game.held(), { jump: false, duck: true })
})

test('while disabled (window closed) keys and pointers neither start a Run nor hold anything', () => {
  const starts: number[] = []
  let isEnabled = false
  const input = new GameInput(
    () => ({ start: () => (starts.push(1), true), hold: () => starts.push(2) }),
    { isEnabled: () => isEnabled, onTouchKeys: () => {}, areTouchKeysInert: () => false },
  )

  equal(input.keyDown(' ', false), true)
  input.pointerDown(1, 0, 100)
  deepEqual(starts, [])
  isEnabled = true
  input.pointerDown(1, 0, 100)
  deepEqual(starts, [1, 2])
})

test('the ↑ jump Touch key starts or continues a Run that is not running, and the starting press holds nothing', () => {
  const game = harness(false)

  game.input.touchKeyDown(5, 'jump')
  deepEqual(game.starts, [true])
  deepEqual(game.held(), nothing)
  game.input.pointerUp(5)
  game.input.touchKeyDown(6, 'jump')
  deepEqual(game.held(), { jump: true, duck: false }, 'the next press during the Run is a jump, held while the finger is down')
  game.input.pointerUp(6)
  deepEqual(game.held(), nothing)
})

test('the ↓ duck Touch key never starts or continues a Run, and holds the duck during one', () => {
  const stopped = harness(false)

  stopped.input.touchKeyDown(5, 'duck')
  deepEqual(stopped.starts, [])
  const game = harness()

  game.input.touchKeyDown(5, 'duck')
  deepEqual(game.held(), { jump: false, duck: true })
  game.input.pointerUp(5)
  deepEqual(game.held(), nothing)
})

test('two fingers on the Touch keys are independent: releasing one never releases the other', () => {
  const game = harness()

  game.input.touchKeyDown(7, 'duck')
  game.input.touchKeyDown(8, 'jump')
  deepEqual(game.held(), { jump: true, duck: true })
  game.input.pointerUp(8)
  deepEqual(game.held(), { jump: false, duck: true })
  game.input.touchKeyDown(9, 'jump')
  game.input.pointerUp(7)
  deepEqual(game.held(), { jump: true, duck: false })
  game.input.pointerUp(9)
  deepEqual(game.held(), nothing, 'all fingers lifted: neither ducking nor holding a jump')
})

test('a second finger on a held Touch key keeps it down until both are lifted', () => {
  const game = harness()

  game.input.touchKeyDown(1, 'jump')
  game.input.touchKeyDown(2, 'jump')
  game.input.pointerUp(1)
  deepEqual(game.held(), { jump: true, duck: false })
  deepEqual(game.looksDown(), { jump: true, duck: false })
  game.input.pointerUp(2)
  deepEqual(game.looksDown(), { jump: false, duck: false })
})

test('the pressed look follows the fingers, also for the press that started the Run, and releaseAll clears it', () => {
  const game = harness(false)

  game.input.touchKeyDown(1, 'jump')
  deepEqual(game.looksDown(), { jump: true, duck: false }, 'the starting press holds nothing but looks pressed')
  game.input.touchKeyDown(2, 'duck')
  deepEqual(game.looksDown(), { jump: true, duck: true })
  game.input.releaseAll()
  deepEqual(game.looksDown(), { jump: false, duck: false })
  deepEqual(game.held(), nothing)
  const reports = game.touchKeys.length

  game.input.keyDown(' ', false)
  game.input.keyUp(' ')
  equal(game.touchKeys.length, reports, 'keyboard keys never change the Touch keys\' look')
})

test('a Touch key pressed while input is disabled does nothing and does not look pressed', () => {
  const game = harness(false, () => false)

  game.input.touchKeyDown(1, 'jump')
  deepEqual(game.starts, [])
  deepEqual(game.touchKeys, [])
})

test('a Touch key activated without a pointer (screen reader) is a short press: start, or a jump until released', () => {
  const stopped = harness(false)

  stopped.input.touchKeyClick('jump', 0, 0)?.()
  deepEqual(stopped.starts, [true])
  const game = harness()
  const releaseJump = game.input.touchKeyClick('jump', 0, 0)

  deepEqual(game.held(), { jump: true, duck: false })
  const releaseDuck = game.input.touchKeyClick('duck', 0, 0)

  deepEqual(game.held(), { jump: true, duck: true })
  releaseJump?.()
  releaseDuck?.()
  deepEqual(game.held(), nothing)
  deepEqual(game.looksDown(), { jump: false, duck: false })
})

test('a click on a Touch key already pressed by a click presses nothing more', () => {
  const game = harness()
  const release = game.input.touchKeyClick('jump', 0, 0)

  game.input.touchKeyClick('jump', 0, 0)
  release?.()
  deepEqual(game.held(), nothing)
})

test('a tap\'s own click (a pointer click soon after the finger left that key) presses nothing more', () => {
  const game = harness(false)

  game.input.touchKeyDown(1, 'jump')
  game.input.touchKeyUp(1, 'jump', 5000)()
  const holds = game.holds.length

  equal(game.input.touchKeyClick('jump', 5010, 1), null)
  equal(game.input.touchKeyClick('jump', 5000 + tapClickMs - 1, 1), null, 'still within the window')
  deepEqual(game.starts, [true], 'only the finger started the Run')
  equal(game.holds.length, holds)
})

test('the release touchKeyUp returns lets go of only that finger', () => {
  const game = harness()

  game.input.touchKeyDown(1, 'jump')
  game.input.touchKeyDown(2, 'duck')
  const release = game.input.touchKeyUp(1, 'jump', 100)

  deepEqual(game.held(), { jump: true, duck: true }, 'held until the caller runs the release a frame later')
  release()
  deepEqual(game.held(), { jump: false, duck: true })
})

test('a click with no finger before it (screen reader, keyboard) is a short press', () => {
  const game = harness()

  for (const clickCount of [0, 1]) {
    const release = game.input.touchKeyClick('duck', 200, clickCount)

    ok(release, `detail ${clickCount}: a press`)
    deepEqual(game.held(), { jump: false, duck: true })
    release()
    deepEqual(game.held(), nothing)
  }
})

test('Enter on a Touch key just after a finger tapped it is a press: a keyboard click is never the tap\'s own', () => {
  const game = harness()

  game.input.touchKeyDown(1, 'jump')
  game.input.touchKeyUp(1, 'jump', 1000)()
  const release = game.input.touchKeyClick('jump', 1100, 0)

  ok(release)
  deepEqual(game.held(), { jump: true, duck: false })
  release()
})

test('a pointer click tapClickMs or more after the lift, or on the other key, is a press', () => {
  const game = harness()

  game.input.touchKeyUp(1, 'jump', 1000)()
  const late = game.input.touchKeyClick('jump', 1000 + tapClickMs, 1)

  ok(late, 'the window has passed')
  deepEqual(game.held(), { jump: true, duck: false })
  late()
  const other = game.input.touchKeyClick('duck', 1010, 1)

  ok(other, 'the lift was on ↑, not ↓')
  deepEqual(game.held(), { jump: false, duck: true })
  other()
})

test('two fingers: each lift marks only its own key\'s click as the tap\'s', () => {
  const game = harness()

  game.input.touchKeyDown(1, 'duck')
  game.input.touchKeyDown(2, 'jump')
  const releaseJump = game.input.touchKeyUp(2, 'jump', 3000)

  equal(game.input.touchKeyClick('jump', 3005, 1), null)
  releaseJump()
  deepEqual(game.held(), { jump: false, duck: true }, 'the duck finger is still down')
  game.input.touchKeyUp(1, 'duck', 3200)()
  equal(game.input.touchKeyClick('duck', 3210, 1), null)
  deepEqual(game.held(), nothing)
})

test('while the Touch keys are inert (Run over, still preview) fingers and clicks press nothing, and work again after', () => {
  const game = harness(false)

  game.inert.isInert = true
  game.input.touchKeyDown(1, 'jump')
  equal(game.input.touchKeyClick('jump', 0, 0), null)
  deepEqual(game.starts, [], 'no new Run skips Your stack')
  deepEqual(game.touchKeys, [], 'no pressed look')
  game.input.touchKeyUp(1, 'jump', 10)()
  game.inert.isInert = false
  game.input.touchKeyDown(2, 'jump')
  deepEqual(game.starts, [true])
})

test('a Touch key held through a crash is released with the keys, so the next Run has no stale duck or jump', () => {
  for (const key of ['duck', 'jump'] as const) {
    const game = harness()

    game.input.touchKeyDown(1, key)
    game.game.isRunning = false
    game.input.releaseTouchKeys()
    deepEqual(game.held(), nothing, `${key}: released at the crash`)
    deepEqual(game.looksDown(), nothing, `${key}: no pressed look on the keys that come back`)
    game.game.isRunning = true
    game.input.touchKeyDown(2, 'jump')
    deepEqual(game.held(), { jump: true, duck: false }, `${key}: the next Run holds only the new press`)
    game.input.pointerUp(2)
    deepEqual(game.held(), nothing, `${key}: all fingers lifted, nothing held`)
    game.input.pointerUp(1)
    deepEqual(game.held(), nothing, `${key}: the old finger's late lift changes nothing`)
  }
})

test('releasing the Touch keys keeps what the keyboard and the clicks of other sources hold, and a click press goes too', () => {
  const game = harness()

  game.input.keyDown('ArrowDown', false)
  game.input.touchKeyDown(1, 'jump')
  game.input.touchKeyClick('duck', 0, 0)
  game.input.releaseTouchKeys()
  deepEqual(game.held(), { jump: false, duck: true }, 'the ↓ key is still held')
  deepEqual(game.looksDown(), nothing)
  game.input.keyUp('ArrowDown')
  deepEqual(game.held(), nothing, 'the Duck click press went with the Touch keys')
  const holds = game.holds.length

  game.input.releaseTouchKeys()
  equal(game.holds.length, holds, 'nothing to release: no hold reported')
})
