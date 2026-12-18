import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import type { CaseSlug } from '@/content'
import type { Theme } from '@/lib/theme'

import { caseList } from '@/content'
import { createCatPetting, DeskRole } from '@/lib/pixel/desk'

import { coffeeRushAt, coffeeRushChanges, coffeeRushMs } from './coffeeRush'
import { plantSwayLimit, plantWiggleMs } from './deskPlant'
import { DeskScene, deskHoldMs, type DeskActions, type DeskClock, type DeskHint, type DeskPicture, type DeskView } from './DeskScene'
import { SignQueue, type Release } from './deskSigns'

const view: DeskView = { home: { yaw: 0.46, pitch: 0.405 }, yaw: [-1.04, 1.13], pitch: [0.18, 0.62] }
const canvas = { width: 8, height: 4 }

const fakeClock = () => {
  let time = 0
  let lastId = 0
  const timers = new Map<number, { at: number; callback: () => void; every: number | null }>()
  const frames = new Map<number, () => void>()

  const add = (callback: () => void, ms: number, every: number | null) => {
    const id = ++lastId

    timers.set(id, { at: time + ms, callback, every })
    return () => void timers.delete(id)
  }

  const clock: DeskClock = {
    now: () => time,
    schedule: (callback, ms) => add(callback, ms, null),
    every: (callback, ms) => add(callback, ms, ms),
    nextFrame: (callback) => {
      const id = ++lastId

      frames.set(id, callback)
      return () => void frames.delete(id)
    },
  }

  const frame = () => {
    const due = [...frames.values()]

    frames.clear()
    for (const callback of due) callback()
  }

  const advance = (ms: number) => {
    const end = time + ms

    while (true) {
      const [id, timer] = [...timers].filter(([, { at }]) => at <= end).sort(([, a], [, b]) => a.at - b.at)[0] ?? []

      if (!timer) break
      time = timer.at
      if (timer.every) timer.at += timer.every
      else timers.delete(id!)
      timer.callback()
    }

    time = end
  }

  return Object.assign(clock, { frame, advance, pending: () => timers.size + frames.size, pendingFrames: () => frames.size })
}

const fakePurr = (now: () => number) => {
  const purr = { endsAt: -Infinity, isDisposed: false }

  return Object.assign(purr, {
    session: {
      click: () => {
        purr.endsAt = now() + 2500
      },
      endsAt: () => purr.endsAt,
      dispose: () => {
        purr.isDisposed = true
      },
    },
  })
}

const sceneOn = (startTheme: Theme = 'light') => {
  const clock = fakeClock()
  const page = { theme: startTheme, isHidden: false }
  const purr = fakePurr(clock.now)
  const plantSound = { plays: 0, isDisposed: false }
  const typingSound = { plays: 0, isDisposed: false }
  const pictures: DeskPicture[] = []
  const hints: (DeskHint | null)[] = []
  const rises: Release[] = []
  const opened: string[] = []
  const signs = { cleared: 0 }
  const ids = new Uint8Array(canvas.width * canvas.height)

  const scene = new DeskScene({
    clock,
    isPageHidden: () => page.isHidden,
    view,
    createPurr: () => purr.session,
    createPlantSound: () => ({
      play: () => void plantSound.plays++,
      dispose: () => void (plantSound.isDisposed = true),
    }),
    createTypingSound: () => ({
      play: () => void typingSound.plays++,
      dispose: () => void (typingSound.isDisposed = true),
    }),
    createPetting: createCatPetting,
    signs: {
      queue: (deps) => new SignQueue({ ...deps, clock }),
      rise: (release) => rises.push(release),
      clearRises: () => signs.cleared++,
    },
    onHint: (hint) => hints.push(hint),
  })

  const paint = (picture: DeskPicture) => {
    pictures.push(picture)
    return { pixels: new Uint8ClampedArray(0), ids, project: () => [0, 0, 0] as [number, number, number] }
  }

  const actions: DeskActions = {
    openGame: () => opened.push('game'),
    openCase: (slug: CaseSlug) => opened.push(slug),
    currentCase: 'ai-note-taker',
  }

  scene.setTheme(startTheme)
  scene.start(paint)
  clock.frame()

  const drawn = () => {
    clock.frame()
    return pictures.at(-1)!
  }

  return { scene, clock, page, purr, plantSound, typingSound, pictures, hints, rises, opened, signs, ids, paint, actions, drawn, hint: () => hints.at(-1) ?? null }
}

test('a drag past 6 px turns the desk within its limits, and releasing it is no click', () => {
  const { scene } = sceneOn()

  scene.grab({ id: 1, x: 100, y: 100, isTouch: false }, DeskRole.Cat)
  equal(scene.dragTo({ id: 1, x: 104, y: 103 }), false, 'under 6 px')
  deepEqual([scene.camera().yaw, scene.camera().pitch], [view.home.yaw, view.home.pitch])
  equal(scene.dragTo({ id: 2, x: 300, y: 100 }), false, 'another pointer')
  equal(scene.dragTo({ id: 1, x: 150, y: 120 }), true)
  equal(scene.camera().yaw, view.home.yaw - 50 * 0.009)
  equal(scene.camera().pitch, view.home.pitch + 20 * 0.005)
  equal(scene.dragTo({ id: 1, x: -2000, y: 2000 }), true)
  deepEqual([scene.camera().yaw, scene.camera().pitch], [view.yaw[1], view.pitch[1]])
  scene.dragTo({ id: 1, x: 2000, y: -2000 })
  deepEqual([scene.camera().yaw, scene.camera().pitch], [view.yaw[0], view.pitch[0]])
  equal(scene.release(2), null)
  equal(scene.isDragging, true)
  deepEqual(scene.release(1), { part: DeskRole.Cat, isTap: false })
  equal(scene.isDragging, false)
})

test('a press that moves under 6 px is a click on the part it started on', () => {
  const { scene } = sceneOn()

  scene.grab({ id: 7, x: 10, y: 10, isTouch: false }, DeskRole.Plant)
  scene.dragTo({ id: 7, x: 13, y: 14 })
  deepEqual(scene.release(7), { part: DeskRole.Plant, isTap: true })
  equal(scene.release(7), null, 'a lost capture after the release changes nothing')
})

test('a finger held still for the hold time takes the gesture until it lifts, and is no tap', () => {
  const { scene, clock } = sceneOn()

  scene.grab({ id: 3, x: 50, y: 50, isTouch: true }, DeskRole.Plant)
  scene.dragTo({ id: 3, x: 53, y: 52 })
  clock.advance(deskHoldMs - 1)
  equal(scene.isHeld, false, 'a swipe before the hold still scrolls')
  clock.advance(1)
  equal(scene.isHeld, true)
  equal(scene.dragTo({ id: 3, x: 50, y: 80 }), true, 'straight down turns the desk')
  equal(scene.camera().pitch, view.home.pitch + 30 * 0.005)
  clock.advance(5000)
  equal(scene.isHeld, true, 'still held while it turns')
  deepEqual(scene.release(3), { part: DeskRole.Plant, isTap: false })
  equal(scene.isHeld, false)
})

test('a held finger lifted without a move is no tap; a quick one is', () => {
  const { scene, clock } = sceneOn()

  scene.grab({ id: 4, x: 50, y: 50, isTouch: true }, DeskRole.Cat)
  clock.advance(deskHoldMs)
  deepEqual(scene.release(4), { part: DeskRole.Cat, isTap: false })

  scene.grab({ id: 5, x: 50, y: 50, isTouch: true }, DeskRole.Cat)
  clock.advance(deskHoldMs - 1)
  deepEqual(scene.release(5), { part: DeskRole.Cat, isTap: true })
})

test('a finger that turns the desk before the hold time never takes the gesture', () => {
  const { scene, clock } = sceneOn()

  scene.grab({ id: 6, x: 50, y: 50, isTouch: true }, DeskRole.Mug)
  equal(scene.dragTo({ id: 6, x: 80, y: 52 }), true)
  clock.advance(deskHoldMs * 3)
  equal(scene.isHeld, false)
  deepEqual(scene.release(6), { part: DeskRole.Mug, isTap: false })
})

test('a mouse or pen press is never held: a long press is still a click', () => {
  const { scene, clock } = sceneOn()

  scene.grab({ id: 1, x: 50, y: 50, isTouch: false }, DeskRole.Computer)
  clock.advance(deskHoldMs * 4)
  equal(scene.isHeld, false)
  deepEqual(scene.release(1), { part: DeskRole.Computer, isTap: true })
})

test('the part under a pixel comes from the last frame painted; outside the canvas there is none', () => {
  const { scene, ids, clock } = sceneOn()

  ids[5 + 2 * canvas.width] = DeskRole.Mug
  clock.frame()
  equal(scene.partAt(5, 2, canvas), DeskRole.Mug)
  equal(scene.partAt(4, 2, canvas), 0)
  for (const [x, y] of [[-1, 0], [0, -1], [canvas.width, 0], [0, canvas.height]]) equal(scene.partAt(x, y, canvas), 0)
})

test('the keys turn the desk by steps within its limits, Home resets, Enter and Space play, 1 to 4 open their Case, others are not the desk\'s', () => {
  const { scene, actions, opened } = sceneOn()

  equal(scene.press('ArrowLeft', actions), true)
  equal(scene.camera().yaw, view.home.yaw - 0.12)
  scene.press('ArrowRight', actions)
  scene.press('ArrowRight', actions)
  equal(scene.camera().yaw, view.home.yaw + 0.12)
  scene.press('ArrowUp', actions)
  equal(scene.camera().pitch, view.home.pitch + 0.07)
  scene.press('ArrowDown', actions)
  scene.press('ArrowDown', actions)
  equal(scene.camera().pitch, view.home.pitch - 0.07)
  for (let i = 0; i < 30; i++) for (const key of ['ArrowLeft', 'ArrowDown']) scene.press(key, actions)
  deepEqual([scene.camera().yaw, scene.camera().pitch], [view.yaw[0], view.pitch[0]])
  for (let i = 0; i < 30; i++) for (const key of ['ArrowRight', 'ArrowUp']) scene.press(key, actions)
  deepEqual([scene.camera().yaw, scene.camera().pitch], [view.yaw[1], view.pitch[1]])
  equal(scene.press('Home', actions), true)
  deepEqual([scene.camera().yaw, scene.camera().pitch, scene.camera().zoom], [view.home.yaw, view.home.pitch, 1])

  for (const key of ['Enter', ' ', '1', '2', '3', '4', '5', '6']) equal(scene.press(key, actions), true, key)
  deepEqual(opened, ['game', 'game', ...caseList.map(({ slug }) => slug)])
  for (const key of ['7', '0', 'a', 'Tab', 'Escape', 'End']) equal(scene.press(key, actions), false, key)
  equal(opened.length, 8)
})

test('a reset brings the home turn back, the monitor smiles and the hint says so for 900 ms', () => {
  const { scene, actions, drawn, hint, clock } = sceneOn()

  scene.react({ kind: 'case-focus', slug: 'payment-flow' })
  scene.press('ArrowLeft', actions)
  scene.activate(DeskRole.Mouse, actions)
  deepEqual([scene.camera().yaw, scene.camera().pitch], [view.home.yaw, view.home.pitch])
  equal(drawn().state.face, 'smile')
  equal(hint(), 'viewReset')
  clock.advance(899)
  equal(hint(), 'viewReset')
  clock.advance(1)
  equal(hint(), null)
})

test('a click on empty space leaves the view, the face and the hint as they are', () => {
  const { scene, actions, drawn, hint } = sceneOn()

  scene.press('ArrowLeft', actions)
  const turned = scene.camera()
  const face = drawn().state.face

  scene.activate(0, actions)
  deepEqual(scene.camera(), turned)
  equal(drawn().state.face, face)
  equal(hint(), null)
})

test('from a 736px viewport the scroll flattens and zooms the desk; narrower or with reduced motion it does not tilt', () => {
  const { scene } = sceneOn()
  const height = 256
  const halfway = { top: 105 - 0.5 * height * 0.64, height }

  scene.scrolled(halfway, 736)
  const { yaw, pitch, zoom, dy } = scene.camera()

  deepEqual({ yaw, pitch, zoom, dy }, { yaw: view.home.yaw * (1 - 0.5 * 0.78), pitch: view.home.pitch * (1 - 0.5 * 0.52), zoom: 1 + 0.5 * 0.16, dy: 1 })
  scene.scrolled({ top: -5000, height }, 1350)
  equal(scene.camera().zoom, 1.16, 'the tilt stops at its full amount')
  scene.scrolled({ top: 200, height }, 1350)
  equal(scene.camera().zoom, 1, 'none above the fold')
  scene.scrolled(halfway, 735)
  deepEqual(scene.camera(), { yaw: view.home.yaw, pitch: view.home.pitch, zoom: 1, dx: 0, dy: 0 })
  scene.scrolled(halfway, 1350)
  scene.setReducedMotion(true)
  deepEqual(scene.camera(), { yaw: view.home.yaw, pitch: view.home.pitch, zoom: 1, dx: 0, dy: 0 })
})

test('the signs are out of view when the desk is turned away from the cat or tilted by the scroll', () => {
  const { scene, actions, drawn } = sceneOn()

  equal(drawn().signs.isInView, true)
  for (let i = 0; i < 8; i++) scene.press('ArrowLeft', actions)
  equal(drawn().signs.isInView, false)
  scene.resetView()
  scene.scrolled({ top: 0, height: 256 }, 1350)
  equal(drawn().signs.isInView, false)
})

test('a Hero event shows its face for its time and then the smile', () => {
  const { scene, drawn, clock } = sceneOn()

  scene.react({ kind: 'case-focus', slug: 'payment-flow' })
  equal(drawn().state.face, 'check')
  clock.advance(1749)
  equal(drawn().state.face, 'check')
  clock.advance(1)
  equal(drawn().state.face, 'smile')
  scene.react({ kind: 'case-close', slug: 'ai-note-taker' })
  clock.advance(2499)
  equal(drawn().state.face, 'audio')
  clock.advance(1)
  equal(drawn().state.face, 'smile')
})

test('the mouse names a part for 1400 ms, any key as the keyboard, and nothing over empty space', () => {
  const { scene, hint, hints, clock } = sceneOn()

  scene.hover(0)
  equal(hints.length, 0)
  const named = ([DeskRole.Computer, DeskRole.Mouse, DeskRole.Plant, DeskRole.Mug, DeskRole.Cat, DeskRole.Keyboard, 10, 23] as const).map((part) => {
    scene.hover(part)
    return hint()
  })

  deepEqual(named, ['computer', 'mouse', 'plant', 'mug', 'cat', 'keyboard', 'keyboard', 'keyboard'])
  clock.advance(1399)
  equal(hint(), 'keyboard')
  clock.advance(1)
  equal(hint(), null)
})

test('a click on a key lights it for 240 ms and opens the current Case; the keyboard opens it with no key lit', () => {
  const { scene, actions, opened, drawn, clock } = sceneOn()

  scene.activate(13, actions)
  equal(drawn().state.activeKey, 3)
  deepEqual(opened, ['ai-note-taker'])
  clock.advance(240)
  equal(drawn().state.activeKey, -1)
  scene.activate(DeskRole.Keyboard, actions)
  equal(drawn().state.activeKey, -1)
  deepEqual(opened, ['ai-note-taker', 'ai-note-taker'])
})

const rushEndMs = coffeeRushChanges.at(-1)!
const [firstKeyMs, secondKeyMs] = coffeeRushChanges.filter((ms) => (coffeeRushAt(ms)?.key ?? -1) >= 0)

test('the mug starts a coffee rush on the typing sound and leaves the Theme alone; a click during it is ignored; the monitor opens the Game window', () => {
  const { scene, actions, hint, hints, drawn, clock, opened, typingSound } = sceneOn()

  scene.activate(DeskRole.Mug, actions)
  equal(hint(), 'coffee')
  equal(typingSound.plays, 1)
  deepEqual(drawn().state.code, coffeeRushAt(0)!.code)
  clock.advance(firstKeyMs - 1)
  equal(drawn().state.activeKey, -1)
  clock.advance(1)
  equal(drawn().state.activeKey, coffeeRushAt(firstKeyMs)!.key, 'the key lights on the keystroke')
  deepEqual(drawn().state.code, coffeeRushAt(firstKeyMs)!.code)

  scene.activate(DeskRole.Mug, actions)
  equal(hints.filter((name) => name === 'coffee').length, 1)
  equal(typingSound.plays, 1, 'an ignored click plays nothing new')
  deepEqual(drawn().state.code, coffeeRushAt(firstKeyMs)!.code, 'no restart')
  scene.hover(DeskRole.Mug)
  equal(hint(), 'coffee', 'the mug hover keeps the rush hint')

  clock.advance(coffeeRushMs - 1 - firstKeyMs)
  equal(drawn().state.face, 'check')
  clock.advance(1)
  deepEqual([drawn().state.face, drawn().state.code, drawn().state.activeKey], ['smile', null, -1])
  deepEqual(drawn().state.steam, coffeeRushAt(coffeeRushMs)!.steam, 'the steam tail rises on')
  equal(drawn().cat, 'awake', 'the light Theme stays')
  scene.hover(DeskRole.Mug)
  equal(hint(), 'mug', 'in the tail the hover works again')

  clock.advance(rushEndMs - coffeeRushMs)
  deepEqual(drawn().state.steam, [], 'the steam is gone')

  scene.activate(DeskRole.Mug, actions)
  deepEqual(drawn().state.steam, coffeeRushAt(0)!.steam, 'a click after the end starts a new rush')
  equal(typingSound.plays, 2)
  scene.activate(DeskRole.Computer, actions)
  deepEqual(opened, ['game'])
})

test('the coffee hint lasts as long as the monitor rush, with or without reduced motion', () => {
  for (const isReduced of [false, true]) {
    const { scene, actions, hint, clock } = sceneOn()

    scene.setReducedMotion(isReduced)
    scene.activate(DeskRole.Mug, actions)
    clock.advance(coffeeRushMs - 1)
    equal(hint(), 'coffee', `reduced: ${isReduced}`)
    clock.advance(1)
    equal(hint(), null, `reduced: ${isReduced}`)
  }
})

test('a click during the steam tail starts a new rush and restarts the typing sound', () => {
  const { scene, actions, hints, drawn, clock, typingSound } = sceneOn()

  scene.activate(DeskRole.Mug, actions)
  clock.advance(coffeeRushMs + 110)
  scene.activate(DeskRole.Mug, actions)
  equal(hints.filter((name) => name === 'coffee').length, 2)
  equal(typingSound.plays, 2)
  deepEqual(drawn().state.code, coffeeRushAt(0)!.code)
  clock.advance(secondKeyMs)
  equal(drawn().state.activeKey, coffeeRushAt(secondKeyMs)!.key, 'one rush steps on, not two')
})

test('with reduced motion the coffee rush and its steam tail keep the typing tempo', () => {
  const { scene, actions, drawn, clock } = sceneOn()

  scene.setReducedMotion(true)
  scene.activate(DeskRole.Mug, actions)
  clock.advance(firstKeyMs)
  equal(drawn().state.activeKey, coffeeRushAt(firstKeyMs)!.key)
  clock.advance(coffeeRushMs - firstKeyMs)
  equal(drawn().state.face, 'smile')
  deepEqual(drawn().state.steam, coffeeRushAt(coffeeRushMs)!.steam)
  clock.advance(rushEndMs - coffeeRushMs)
  deepEqual(drawn().state.steam, [])
})

test('a click on the cat purrs: the hint says so, a note rises at once and the cat smiles until the session ends', () => {
  const { scene, actions, hint, rises, drawn, clock, purr } = sceneOn()

  clock.advance(3000)
  equal(drawn().cat, 'awake')
  scene.activate(DeskRole.Cat, actions)
  equal(hint(), 'purr')
  deepEqual(rises.map(({ kind, at }) => [kind, at]), [['note', 3000]])
  equal(drawn().cat, 'smile')
  equal(drawn().signs.sign, 'note')
  clock.advance(1000)
  scene.activate(DeskRole.Cat, actions)
  equal(purr.endsAt, 6500, 'a second click extends the session')
  clock.advance(2499)
  equal(drawn().cat, 'smile')
  clock.advance(2)
  equal(drawn().cat, 'awake')
  equal(drawn().signs.sign, null)
})

test('in the dark a click wakes the sleeping cat with no new Z\'s, and it sleeps with Z\'s again after the session', () => {
  const { scene, actions, rises, drawn, clock } = sceneOn('dark')

  equal(drawn().cat, 'asleep')
  equal(drawn().signs.sign, 'z')
  clock.advance(2500)
  scene.activate(DeskRole.Cat, actions)
  equal(drawn().cat, 'smile')
  clock.advance(2499)
  equal(drawn().cat, 'smile')
  ok(rises.filter(({ at }) => at > 2500 && at < 5000).every(({ kind }) => kind === 'note'), 'no Z during the session')
  clock.advance(2)
  equal(drawn().cat, 'asleep')
  clock.advance(2000)
  equal(rises.at(-1)?.kind, 'z')
})

test('a Theme switch ends the smile at once while the Purr session runs on', () => {
  const { scene, actions, purr, drawn, clock } = sceneOn()

  scene.activate(DeskRole.Cat, actions)
  equal(drawn().cat, 'smile')
  clock.advance(500)
  scene.setTheme('dark')
  equal(drawn().cat, 'asleep')
  equal(drawn().signs.sign, 'note', 'the session runs on')
  equal(purr.isDisposed, false)
  clock.advance(2001)
  equal(drawn().signs.sign, 'z')
})

test('setting the Theme the desk already has keeps the smile', () => {
  const { scene, actions, drawn } = sceneOn('dark')

  scene.activate(DeskRole.Cat, actions)
  scene.setTheme('dark')
  equal(drawn().cat, 'smile')
})

test('a click on the plant says hello, plays its sound and wiggles it on animation frames until it rests; with reduced motion it stays still but still sounds', () => {
  const { scene, actions, hint, pictures, clock, plantSound } = sceneOn()
  const from = pictures.length

  scene.activate(DeskRole.Plant, actions)
  equal(hint(), 'sprout')
  equal(plantSound.plays, 1)

  for (let ms = 0; ms <= plantWiggleMs + 100; ms += 16) {
    clock.advance(16)
    clock.frame()
  }

  const sways = pictures.slice(from).map(({ state }) => state.plantSway ?? 0)

  ok(sways.some((sway) => sway > 0) && sways.some((sway) => sway < 0), 'it swings both ways')
  ok(sways.every((sway) => Math.abs(sway) <= plantSwayLimit))
  equal(sways.at(-1), 0)
  equal(clock.pendingFrames(), 0, 'the wiggle asks for no more frames')

  scene.setReducedMotion(true)
  clock.frame()
  const still = pictures.length

  scene.activate(DeskRole.Plant, actions)
  equal(hint(), 'sprout')
  equal(plantSound.plays, 2)
  clock.advance(16)
  clock.frame()
  ok(pictures.slice(still).every(({ state }) => state.plantSway === 0))
  equal(clock.pendingFrames(), 0)
})

test('the idle clock runs only while the desk is visible, no dialog is open, nothing is dragged and the tab shows — but never stops on a blink', () => {
  const { scene, page, drawn, clock } = sceneOn()

  clock.advance(165 * 3)
  equal(drawn().state.time, 495)

  const pauses: [() => void, () => void][] = [
    [() => scene.setVisible(false), () => scene.setVisible(true)],
    [() => scene.setDialogOpen(true), () => scene.setDialogOpen(false)],
    [() => (page.isHidden = true), () => (page.isHidden = false)],
    [() => scene.grab({ id: 1, x: 0, y: 0, isTouch: false }, 0), () => scene.release(1)],
  ]

  for (const [pause, resume] of pauses) {
    const before = drawn().state.time

    pause()
    clock.advance(1000)
    equal(drawn().state.time, before)
    resume()
  }

  // 3300 ms is inside the first blink (3235 to 3400).
  clock.advance(3300 - drawn().state.time!)
  equal(drawn().state.time, 3300)
  scene.setVisible(false)
  clock.advance(1000)
  equal(drawn().state.time, 3465)
})

test('with reduced motion the clock and the rises stop, and the one still sign shows the current state', () => {
  const { scene, rises, signs, drawn, clock } = sceneOn('dark')

  equal(rises.length, 1)
  scene.setReducedMotion(true)
  equal(signs.cleared, 1, 'rises cut short are cleared')
  deepEqual(drawn().signs, { isInView: true, sign: 'z', isStill: true })
  clock.advance(6000)
  equal(rises.length, 1, 'the queue runs on, nothing rises')
  equal(drawn().state.time, 0)
  scene.setReducedMotion(false)
  equal(signs.cleared, 2)
  clock.advance(2000)
  equal(rises.length, 2)
})

test('dispose leaves no timer, frame or interval, stops the sign queue and ends the Purr session and both short sounds; a new start runs again', () => {
  const { scene, actions, clock, purr, plantSound, typingSound, hints, pictures, rises, paint } = sceneOn('dark')

  scene.activate(DeskRole.Cat, actions)
  scene.activate(DeskRole.Plant, actions)
  scene.activate(12, actions)
  scene.react({ kind: 'case-focus', slug: 'payment-flow' })
  scene.hover(DeskRole.Mug)
  scene.activate(DeskRole.Mug, actions)
  scene.dispose()

  equal(clock.pending(), 0)
  equal(purr.isDisposed, true)
  equal(plantSound.isDisposed, true)
  equal(typingSound.isDisposed, true)
  const counts = [hints.length, pictures.length, rises.length]

  clock.advance(60_000)
  clock.frame()
  deepEqual([hints.length, pictures.length, rises.length], counts)

  scene.start(paint)
  clock.frame()
  equal(pictures.length, counts[1] + 1)
  equal(rises.length, counts[2] + 1, 'a Z at once, the last release long ago')
  clock.advance(2000)
  equal(rises.length, counts[2] + 2)
})
