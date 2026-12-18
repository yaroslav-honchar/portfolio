import { deepEqual, equal, ok } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import type { GameResult, GameSnapshot, Phase } from '../field/Game'

import { createRun } from '../field/core'
import { flightSeconds } from './flight'
import { GameWindowController, type WindowKeyPress, type WindowGame } from './GameWindowController'
import { shortPressMs } from './input'
import { phoneView, zoomedView, type GameScreen, type Viewport, type ZoomedView } from './monitor'

const desktop: Viewport = { width: 1350, height: 900, devicePixelRatio: 1 }
const phone: GameScreen = { width: 390, height: 844, devicePixelRatio: 3, safeArea: { top: 0, right: 0, bottom: 0, left: 0 }, pointers: { hasFine: false, hasCoarse: true } }
const deskPose = {
  camera: { yaw: 0.46, pitch: 0.405, zoom: 1, dx: 0, dy: 0 },
  canvas: { width: 320, height: 256 },
  rect: { left: 616, top: 152, width: 702, height: 561.6 },
}
const dimPoint = [5, 5] as const
const { glass } = zoomedView(desktop)
const glassPoint = [glass.left + glass.width / 2, glass.top + glass.height / 2] as const
const frameMs = (flightSeconds * 1000) / 4
const result: GameResult = { score: 120, collectedThisRun: ['TypeScript'], best: 120, stack: ['TypeScript'], ending: 'a bug got you' }
const key = (pressed: string, focus: Partial<WindowKeyPress> = {}): WindowKeyPress => ({ key: pressed, isRepeat: false, hasModifier: false, isOnButton: false, isOnLink: false, ...focus })

type HarnessOptions = {
  isPhone?: boolean
  isInstant?: boolean
  isStill?: boolean
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const windowHarness = ({ isPhone = false, isInstant = false, isStill = false }: HarnessOptions = {}) => {
  const log: string[] = []
  let paints = 0
  let now = 0
  let nextId = 1
  const pending = new Map<number, (now: number) => void>()
  let pendingBacks = 0
  let phase: Phase = 'ready'
  let published: GameSnapshot | null = null
  const gameListeners = new Set<() => void>()
  const game: WindowGame = {
    start: () => {
      log.push('start')
      phase = 'running'
      return true
    },
    hold: ({ jump, duck }) => log.push(`hold ${jump ? 'jump' : ''}${duck ? 'duck' : ''}`.trim()),
    phase: () => phase,
    pause: () => {
      log.push('pause')
      if (phase === 'running') phase = 'paused'
    },
    reset: () => {
      log.push('reset')
      phase = 'ready'
    },
    wakeSound: () => log.push('wake sound'),
    subscribe: (listener) => {
      gameListeners.add(listener)

      return () => {
        gameListeners.delete(listener)
      }
    },
    snapshot: () => published,
  }
  const view: ZoomedView = isPhone ? phoneView(phone) : zoomedView(desktop)
  const viewport: Viewport = isPhone ? phone : desktop
  const canvas = { width: 0, height: 0, style: {}, getContext: () => null }
  const dim = {
    style: {
      set opacity(_: string) {
        paints++
      },
    },
  }

  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal('requestAnimationFrame', (callback: (now: number) => void) => (pending.set(nextId, callback), nextId++))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void pending.delete(id))
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('document', { documentElement: { classList: { contains: () => false } } })
  vi.stubGlobal('history', {
    state: null,
    pushState: () => log.push('history push'),
    back: () => {
      pendingBacks += 1
      log.push('history back')
    },
  })
  const controller = new GameWindowController()
  const snapshots = [controller.snapshot()]

  controller.subscribe(() => snapshots.push(controller.snapshot()))
  controller.connect(
    {
      showDialog: () => log.push('show dialog'),
      closeDialog: () => log.push('close dialog'),
      focusDialog: () => log.push('focus dialog'),
      leaveStack: () => log.push('leave stack'),
      deskAnchor: () => ({ pose: () => deskPose, setAway: (isAway) => log.push(isAway ? 'desk away' : 'desk shown') }),
      closed: () => log.push('closed'),
    },
    { canvas: canvas as unknown as HTMLCanvasElement, dim: dim as unknown as HTMLElement },
  )
  controller.setLayout({ view, viewport, isInstant, isStill, areTouchKeysInert: false })
  controller.attachGame(game)

  return {
    controller,
    log,
    paints: () => paints,
    snapshots,
    state: () => controller.snapshot(),
    setPhase: (next: Phase) => {
      phase = next
    },
    publish: (next: Phase, withResult: GameResult | null = null) => {
      phase = next
      published = { state: { phase: next, run: createRun(7), best: 0 }, result: withResult }
      for (const listener of gameListeners) listener()
    },
    frames: (count = 30) => {
      for (let i = 0; i < count && pending.size; i++) {
        now += frameMs
        const callbacks = [...pending.values()]

        pending.clear()
        log.push('frame')
        for (const callback of callbacks) callback(now)
      }
    },
    landBack: () => {
      for (; pendingBacks > 0; pendingBacks--) controller.popped()
    },
    pendingFrames: () => pending.size,
    land() {
      controller.followOpen(true)
      this.frames()
      log.length = 0
    },
  }
}

const after = (log: string[], from: string) => log.slice(log.indexOf(from))

test('opening shows the dialog, hides the page desk and lands; input reaches the game only once landed', () => {
  const harness = windowHarness()

  equal(harness.controller.followOpen(true), true)
  deepEqual(harness.log, ['show dialog', 'desk away'])
  equal(harness.state().isLanded, false)

  equal(harness.controller.keyDown(key(' ')), true, 'a game key is prevented while flying')
  equal(harness.controller.fieldPointerDown(1, 10, 100, false), true)
  harness.controller.touchKeyDown(2, 'jump')
  ok(!harness.log.includes('start'), 'nothing starts during the flight')

  harness.frames()
  equal(harness.state().isLanded, true)
  harness.controller.keyDown(key(' '))
  ok(harness.log.includes('start'))
})

test('a close shows the page desk, closes the dialog, then runs its follow-up, in one task', () => {
  const harness = windowHarness()

  harness.land()
  harness.controller.requestClose(() => harness.log.push('follow-up'))
  deepEqual(harness.log, ['focus dialog'], 'focus goes to the dialog; nothing else before the flight lands')
  equal(harness.state().isLanded, false)

  harness.frames()
  const landing = after(harness.log, 'desk shown')

  deepEqual(landing, ['desk shown', 'close dialog', 'follow-up'])
  deepEqual(harness.log.filter((entry) => entry === 'history back' || entry === 'history push'), [], 'a desktop never touches history')
})

test('a close while closing only replaces the follow-up', () => {
  const harness = windowHarness()

  harness.land()
  harness.controller.requestClose(() => harness.log.push('first'))
  harness.frames(2)
  harness.controller.requestClose(() => harness.log.push('second'))
  harness.frames()
  equal(harness.log.filter((entry) => entry === 'focus dialog').length, 1)
  ok(!harness.log.includes('first'))
  deepEqual(after(harness.log, 'desk shown'), ['desk shown', 'close dialog', 'second'])
})

test('a close when already closed does nothing', () => {
  const harness = windowHarness()

  harness.controller.requestClose(() => harness.log.push('follow-up'))
  harness.frames()
  deepEqual(harness.log, [])
})

test('reduced motion opens and closes at once', () => {
  const harness = windowHarness({ isInstant: true })

  harness.controller.followOpen(true)
  equal(harness.state().isLanded, true)
  harness.log.length = 0
  harness.controller.requestClose(() => harness.log.push('follow-up'))
  deepEqual(harness.log, ['focus dialog', 'desk shown', 'close dialog', 'follow-up'])
})

test('the Stack link resets the game, leaves the history entry and navigates only after the back has landed', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  harness.frames()
  harness.publish('over', result)
  harness.log.length = 0

  harness.controller.followStackLink(() => harness.log.push('navigate'))
  deepEqual(harness.log.slice(0, 3), ['reset', 'history back', 'focus dialog'])
  harness.frames()
  deepEqual(after(harness.log, 'desk shown'), ['desk shown', 'close dialog'], 'landed, but the back has not')
  harness.landBack()
  equal(harness.log.at(-1), 'navigate')
  equal(harness.log.filter((entry) => entry === 'navigate').length, 1)
})

test('the Stack link navigates when the flight lands if the back landed first', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  harness.frames()
  harness.controller.followStackLink(() => harness.log.push('navigate'))
  harness.landBack()
  ok(!harness.log.includes('navigate'))
  harness.frames()
  deepEqual(after(harness.log, 'desk shown'), ['desk shown', 'close dialog', 'navigate'])
})

test('on a desktop the Stack link navigates right after the dialog closes', () => {
  const harness = windowHarness()

  harness.land()
  harness.controller.followStackLink(() => harness.log.push('navigate'))
  harness.frames()
  deepEqual(after(harness.log, 'desk shown'), ['desk shown', 'close dialog', 'navigate'])
})

test('a backdrop click during a Run pauses it, releases input and asks', () => {
  for (const phase of ['running', 'paused'] as const) {
    const harness = windowHarness()

    harness.land()
    harness.setPhase(phase)
    harness.controller.keyDown(key('ArrowDown'))
    harness.log.length = 0
    harness.controller.clickBackdrop(...dimPoint)
    deepEqual(harness.log, ['pause', 'hold'], phase)
    equal(harness.state().isAsking, true)
    equal(harness.state().isLanded, true, 'the window stays open')
  }
})

test('a backdrop click when ready, over or on the still preview closes', () => {
  const cases = [
    { phase: 'ready', isStill: false },
    { phase: 'over', isStill: false },
    { phase: 'running', isStill: true },
  ] as const

  for (const { phase, isStill } of cases) {
    const harness = windowHarness({ isStill })

    harness.land()
    harness.setPhase(phase)
    harness.controller.clickBackdrop(...dimPoint)
    deepEqual(harness.log, ['focus dialog'], `${phase}${isStill ? ' still' : ''}`)
    equal(harness.state().isAsking, false)
    equal(harness.state().isLanded, false)
  }
})

test('while asking, a backdrop click and game keys do nothing', () => {
  const harness = windowHarness()

  harness.land()
  harness.setPhase('running')
  harness.controller.clickBackdrop(...dimPoint)
  harness.log.length = 0
  harness.controller.clickBackdrop(...dimPoint)
  equal(harness.controller.keyDown(key(' ')), true, 'prevented')
  harness.controller.keyDown(key('ArrowUp'))
  deepEqual(harness.log, [])
  equal(harness.state().isAsking, true)
})

test('a backdrop click on a desk pixel, before landing or in the Phone view does nothing', () => {
  const onDesk = windowHarness()

  onDesk.land()
  onDesk.controller.clickBackdrop(...glassPoint)
  deepEqual(onDesk.log, [])
  equal(onDesk.state().isLanded, true)

  const flying = windowHarness()

  flying.controller.followOpen(true)
  flying.controller.clickBackdrop(...dimPoint)
  deepEqual(flying.log, ['show dialog', 'desk away'])

  const onPhone = windowHarness({ isPhone: true })

  onPhone.controller.followOpen(true)
  onPhone.frames()
  onPhone.log.length = 0
  onPhone.controller.clickBackdrop(-5, -5)
  deepEqual(onPhone.log, [])
})

test('every kind of close drops the question, and Keep playing removes it with the Run paused', () => {
  const harness = windowHarness()

  harness.land()
  harness.setPhase('running')
  harness.controller.clickBackdrop(...dimPoint)
  harness.controller.keepPlaying()
  equal(harness.state().isAsking, false)
  ok(!harness.log.includes('start'), 'the Run stays paused')

  harness.controller.clickBackdrop(...dimPoint)
  harness.controller.requestClose()
  equal(harness.state().isAsking, false)

  const native = windowHarness()

  native.land()
  native.setPhase('running')
  native.controller.clickBackdrop(...dimPoint)
  native.controller.dialogClosed()
  equal(native.state().isAsking, false)
  equal(native.state().isLanded, false)
  equal(native.log.at(-1), 'closed')
})

test('Escape closes without asking, also during a Run', () => {
  const harness = windowHarness()

  harness.land()
  harness.setPhase('running')
  equal(harness.controller.keyDown(key('Escape')), true)
  equal(harness.state().isAsking, false)
  equal(harness.state().isLanded, false)
})

test('a back from the Phone view\'s entry closes, and leaves the history as before', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  ok(harness.log.includes('history push'))
  harness.frames()
  harness.controller.popped()
  equal(harness.state().isLanded, false)
  harness.frames()
  ok(!harness.log.includes('history back'), 'the visitor\'s back already removed the entry')
  deepEqual(after(harness.log, 'desk shown'), ['desk shown', 'close dialog'])
})

test('a close in the Phone view goes back once; a desktop popstate closes nothing', () => {
  const onPhone = windowHarness({ isPhone: true })

  onPhone.controller.followOpen(true)
  onPhone.frames()
  onPhone.controller.requestClose()
  onPhone.frames()
  onPhone.landBack()
  equal(onPhone.log.filter((entry) => entry === 'history back').length, 1)

  const onDesktop = windowHarness()

  onDesktop.land()
  onDesktop.controller.popped()
  equal(onDesktop.state().isLanded, true)
})

test('a view that turns into the Phone view while open gets its history entry', () => {
  const harness = windowHarness()

  harness.controller.phoneViewShown()
  deepEqual(harness.log, [], 'closed: no entry')
  harness.land()
  harness.controller.phoneViewShown()
  deepEqual(harness.log, ['history push'])
})

test('a turn pauses the Run and releases what is held', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  harness.frames()
  harness.setPhase('running')
  harness.controller.touchKeyDown(1, 'duck')
  equal(harness.state().touchKeysDown.duck, true)
  harness.log.length = 0
  harness.controller.turned()
  deepEqual(harness.log, ['pause', 'hold'])
  equal(harness.state().touchKeysDown.duck, false)
})

test('Touch keys held are released when the keys go away, and their release waits for the next frame', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  harness.frames()
  harness.setPhase('running')
  harness.controller.touchKeyDown(1, 'duck')
  harness.controller.touchKeyLifted(1, 'duck', 100)
  equal(harness.state().touchKeysDown.duck, true, 'still held until the next frame')
  equal(harness.pendingFrames(), 1, 'only the release waits: the flight has landed')
  harness.frames(1)
  equal(harness.state().touchKeysDown.duck, false)

  harness.controller.touchKeyDown(2, 'jump')
  equal(harness.state().touchKeysDown.jump, true)
  harness.controller.releaseTouchKeys()
  equal(harness.state().touchKeysDown.jump, false)
})

test('a Touch key click of its own is held for a short press', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  harness.frames()
  harness.controller.touchKeyClicked('jump', 5000, 0)
  equal(vi.getTimerCount(), 1)
  ok(harness.log.includes('start'))
  vi.advanceTimersByTime(shortPressMs - 1)
  equal(harness.state().touchKeysDown.jump, true)
  vi.advanceTimersByTime(1)
  equal(harness.state().touchKeysDown.jump, false)
})

test('Jump in the frame before Your stack shows does not start a new Run', () => {
  const harness = windowHarness({ isPhone: true })

  harness.controller.followOpen(true)
  harness.frames()
  harness.setPhase('over')
  harness.log.length = 0
  harness.controller.touchKeyDown(1, 'jump')
  harness.controller.touchKeyClicked('jump', 5000, 0)
  deepEqual(harness.log, [])
})

test('a field press is taken only off the Phone view, the still preview and after a crash, with the main button', () => {
  const harness = windowHarness()

  harness.land()
  equal(harness.controller.fieldPointerDown(1, 10, 100, true), false, 'another mouse button')
  harness.setPhase('over')
  equal(harness.controller.fieldPointerDown(1, 10, 100, false), false, 'after a crash')
  harness.setPhase('ready')
  equal(harness.controller.fieldPointerDown(1, 10, 100, false), true)
  ok(harness.log.includes('start'))

  const still = windowHarness({ isStill: true })

  still.land()
  equal(still.controller.fieldPointerDown(1, 10, 100, false), false)

  const onPhone = windowHarness({ isPhone: true })

  onPhone.controller.followOpen(true)
  onPhone.frames()
  equal(onPhone.controller.fieldPointerDown(1, 10, 100, false), false)
})

test('the result follows the game, and focus leaves Your stack before it goes', () => {
  const harness = windowHarness()

  harness.land()
  harness.publish('running')
  equal(harness.state().result, null)
  deepEqual(harness.log, [])
  harness.publish('over', result)
  equal(harness.state().result, result)
  harness.controller.playAgain()
  harness.publish('running')
  deepEqual(harness.log, ['start', 'leave stack'])
  equal(harness.state().result, null)

  harness.controller.attachGame(null)
  harness.controller.keyDown(key(' '))
  equal(harness.log.filter((entry) => entry === 'start').length, 1, 'a detached game gets no input')
})

test('a reopened window keeps a paused Run paused and never shows the question', () => {
  const harness = windowHarness()

  harness.land()
  harness.setPhase('running')
  harness.controller.clickBackdrop(...dimPoint)
  harness.controller.requestClose()
  harness.frames()
  harness.controller.dialogClosed()
  harness.controller.followOpen(true)
  harness.frames()
  equal(harness.state().isLanded, true)
  equal(harness.state().isAsking, false)
  ok(!harness.log.includes('start'))
})

test('closing the dialog or unmounting ends closed with the page desk shown', () => {
  const harness = windowHarness()

  harness.controller.followOpen(true)
  harness.frames(2)
  harness.controller.dialogClosed()
  deepEqual(harness.log.slice(-2), ['desk shown', 'closed'])
  harness.frames()
  equal(harness.state().isLanded, false, 'no landing after the close')

  const unmounted = windowHarness()

  unmounted.controller.followOpen(true)
  unmounted.controller.dispose()
  equal(unmounted.log.at(-1), 'desk shown')

  const closed = windowHarness()

  equal(closed.controller.followOpen(false), false)
  deepEqual(closed.log, ['close dialog'])
})

test('a window that is not measured yet does not open', () => {
  const harness = windowHarness()

  harness.controller.setLayout({ view: null, viewport: null, isInstant: false, isStill: false, areTouchKeysInert: false })
  equal(harness.controller.followOpen(true), false)
  deepEqual(harness.log, [])
})

test('every gesture wakes the attached game\'s sound', () => {
  const harness = windowHarness()

  harness.controller.wakeSound()
  deepEqual(harness.log, ['wake sound'])
  equal(harness.snapshots.length, 1, 'no publish')
})

test('a refit repaints the desk once when landed, and never while opening, closing or without a view', () => {
  const harness = windowHarness()

  harness.controller.followOpen(true)
  let before = harness.paints()

  harness.controller.repaintLanded()
  equal(harness.paints(), before, 'nothing while opening')

  harness.frames()
  before = harness.paints()
  harness.controller.repaintLanded()
  equal(harness.paints(), before + 1, 'once when landed')

  harness.controller.requestClose()
  before = harness.paints()
  harness.controller.repaintLanded()
  equal(harness.paints(), before, 'nothing while closing')

  harness.frames()
  before = harness.paints()
  harness.controller.repaintLanded()
  equal(harness.paints(), before, 'nothing once closed')

  const unmeasured = windowHarness()

  unmeasured.land()
  unmeasured.controller.setLayout({ view: null, viewport: null, isInstant: false, isStill: false, areTouchKeysInert: false })
  before = unmeasured.paints()
  unmeasured.controller.repaintLanded()
  equal(unmeasured.paints(), before, 'nothing without a view')
})
