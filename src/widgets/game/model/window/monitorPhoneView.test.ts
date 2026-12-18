import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { fieldPixels } from '../field/draw'
import {
  backArrowSize,
  fieldSize,
  gameView,
  isPhone,
  paintZoomedDesk,
  phoneView,
  placeField,
  zoomedView,
  type CssRect,
  type GameScreen,
  type SafeArea,
} from './monitor'

const noInsets: SafeArea = { top: 0, right: 0, bottom: 0, left: 0 }
const touch = { hasFine: false, hasCoarse: true }
const mouse = { hasFine: true, hasCoarse: false }
const screen = (width: number, height: number, devicePixelRatio: number, safeArea = noInsets, pointers = touch): GameScreen => ({
  width,
  height,
  devicePixelRatio,
  safeArea,
  pointers,
})

const portraits = [screen(390, 844, 3), screen(360, 640, 2), screen(412, 915, 2.625)]
const landscapes = [screen(844, 390, 3), screen(640, 360, 2), screen(915, 412, 2.625)]
const notchedPortrait = screen(390, 844, 3, { top: 47, right: 0, bottom: 34, left: 0 })
const notchedLandscape = screen(844, 390, 3, { top: 0, right: 47, bottom: 21, left: 47 })

const label = ({ width, height, devicePixelRatio }: GameScreen) => `${width}×${height} at ${devicePixelRatio}x`
const right = (rect: CssRect) => rect.left + rect.width
const bottom = (rect: CssRect) => rect.top + rect.height
const inside = (inner: CssRect, outer: CssRect) =>
  inner.left >= outer.left - 1e-9 && inner.top >= outer.top - 1e-9 && right(inner) <= right(outer) + 1e-9 && bottom(inner) <= bottom(outer) + 1e-9
const overlaps = (a: CssRect, b: CssRect) => a.left < right(b) && b.left < right(a) && a.top < bottom(b) && b.top < bottom(a)
const safeRect = ({ width, height, safeArea }: GameScreen): CssRect => ({
  left: safeArea.left,
  top: safeArea.top,
  width: width - safeArea.left - safeArea.right,
  height: height - safeArea.top - safeArea.bottom,
})

const fieldOf = (view: ReturnType<typeof phoneView>) => {
  const { offset } = placeField(view, fieldPixels)

  return { ...offset, left: view.glass.left + offset.left, top: view.glass.top + offset.top }
}

const isWhole = (value: number) => Math.abs(value - Math.round(value)) < 1e-6

test('the field size the window plans with is the field the game draws', () => {
  deepEqual(fieldSize, fieldPixels)
})

test('a Phone is touch only with the viewport\'s shorter side at most 600 CSS px, in either orientation', () => {
  for (const phone of [...portraits, ...landscapes]) equal(isPhone(phone), true, label(phone))
  equal(isPhone(screen(600, 960, 2)), true)
  equal(isPhone(screen(601, 960, 2)), false, 'a tablet')
  equal(isPhone(screen(768, 1024, 2)), false, 'a tablet')
  equal(isPhone(screen(390, 844, 2, noInsets, mouse)), false, 'a narrow window with a mouse')
  equal(isPhone(screen(390, 844, 2, noInsets, { hasFine: true, hasCoarse: true })), false, 'a touch laptop with a trackpad')
  equal(isPhone(screen(390, 844, 2, noInsets, { hasFine: false, hasCoarse: false })), false, 'no pointer at all')
})

test('a desktop, a narrow mouse window and a touch laptop get the zoomed view exactly as before', () => {
  for (const desktop of [screen(1350, 900, 1, noInsets, mouse), screen(390, 844, 3, noInsets, mouse), screen(1350, 900, 2, noInsets, { hasFine: true, hasCoarse: true })]) {
    const view = gameView(desktop)

    equal(view.phone, null, label(desktop))
    deepEqual(view, zoomedView(desktop), label(desktop))
  }

  for (const phone of [...portraits, ...landscapes]) deepEqual(gameView(phone), phoneView(phone), label(phone))
})

test('in the Phone view one art pixel is a whole number of device pixels, the same as one pixel of the monitor', () => {
  for (const phone of [...portraits, ...landscapes, notchedPortrait, notchedLandscape]) {
    const view = phoneView(phone)

    ok(Number.isInteger(view.deviceScale) && view.deviceScale >= 1, label(phone))
    ok(Math.abs(view.scale * phone.devicePixelRatio - view.deviceScale) < 1e-9, label(phone))
    const { fit } = placeField(view, fieldPixels)

    equal(fit.scale, view.deviceScale, `${label(phone)}: the field and the monitor share the pixel size`)
    const field = fieldOf(view)

    for (const value of [field.left, field.top, field.width, field.height, view.glass.left, view.glass.top])
      ok(isWhole(value * phone.devicePixelRatio), `${label(phone)}: ${value} CSS px is off the device grid`)
    ok(view.canvas.width * view.scale >= phone.width && view.canvas.height * view.scale >= phone.height, label(phone))
  }
})

test('in portrait the field is as wide as whole device pixels allow inside the safe width; the glass is never cut', () => {
  for (const phone of [...portraits, notchedPortrait]) {
    const view = phoneView(phone)
    const safe = safeRect(phone)
    const field = fieldOf(view)

    ok(inside(view.glass, safe) && inside(field, view.glass), `${label(phone)}: glass ${JSON.stringify(view.glass)}`)
    const safeDevicePixels = safe.width * phone.devicePixelRatio

    ok((view.deviceScale + 1) * fieldPixels.width > safeDevicePixels, `${label(phone)}: one more device pixel would still fit`)
    equal(view.phone?.orientation, 'portrait')
  }
})

test('at 390×844 the field is wider than in the stage 7a view and spans at least 85% of the width', () => {
  const phone = portraits[0]
  const field = fieldOf(phoneView(phone))

  ok(field.width > placeField(zoomedView(phone), fieldPixels).offset.width)
  ok(field.width >= 0.85 * phone.width, `${field.width}px`)
})

test('in portrait the monitor is at the top, Your stack has the room under it, and the desk surface reaches the bottom edge', () => {
  for (const phone of [...portraits, notchedPortrait]) {
    const view = phoneView(phone)
    const layout = view.phone!

    ok(view.monitor.top >= phone.safeArea.top && view.monitor.top < phone.safeArea.top + view.scale, `${label(phone)}: monitor at ${view.monitor.top}`)
    equal(view.isStackOnGlass, false)
    ok(view.stack.top >= bottom(view.monitor) && view.stack.top >= bottom(view.chin), `${label(phone)}: Your stack overlaps the monitor`)
    ok(view.stack.height >= 300, `${label(phone)}: only ${view.stack.height}px under the monitor`)
    const desk = layout.desk!.rect

    deepEqual([desk.left, desk.width, bottom(desk)], [0, phone.width, phone.height], `${label(phone)}: the desk surface spans the screen to its bottom edge`)
    ok(isWhole(desk.top / view.scale), `${label(phone)}: the surface starts on a desk pixel row`)
  }
})

test('in portrait the desk is a wooden top with grain, its front edge low on the screen and the shadow under it, all on whole desk pixels', () => {
  for (const phone of [...portraits, notchedPortrait]) {
    const view = phoneView(phone)
    const { rect, tabletop, grain, frontEdge, underside } = view.phone!.desk!
    const name = label(phone)

    equal(tabletop.top, rect.top, name)
    ok(Math.abs(bottom(tabletop) - frontEdge.top) < 1e-9 && Math.abs(bottom(frontEdge) - underside.top) < 1e-9, `${name}: a gap between the parts`)
    equal(bottom(underside), phone.height, `${name}: the shadow reaches the bottom edge`)
    for (const part of [tabletop, frontEdge, underside]) deepEqual([part.left, part.width], [0, phone.width], `${name}: a part not across the screen`)
    const edges = [tabletop.top, frontEdge.top, frontEdge.height, underside.top, ...grain.flatMap((streak) => [streak.left, streak.top, streak.width, streak.height])]

    for (const value of edges) ok(isWhole(value / view.scale), `${name}: ${value} off the desk pixel grid`)
    ok(frontEdge.height / view.scale >= 2, `${name}: the front edge needs a lit lip and a face`)
    ok(underside.height / view.scale >= 1, `${name}: no shadow under the front edge`)
    ok(grain.length >= 3, `${name}: a few grain streaks`)

    for (const streak of grain) {
      ok(inside(streak, tabletop), `${name}: grain ${JSON.stringify(streak)} off the tabletop`)
      equal(streak.height, view.scale, `${name}: a grain streak is one desk pixel tall`)
    }

    for (const key of Object.values(view.phone!.keys)) ok(bottom(key) <= frontEdge.top, `${name}: a key over the front edge`)
    ok(frontEdge.top >= phone.height * 0.75, `${name}: the front edge at ${frontEdge.top}`)
  }
})

test('in portrait the desk surface starts right under the scene: no row of page between the model and the surface', () => {
  for (const phone of portraits) {
    const view = phoneView(phone)
    const pixels = paintZoomedDesk(view.camera, view.canvas.width, view.canvas.height, 'awake')
    const row = Math.round(view.phone!.desk!.rect.top / view.scale)
    const isPainted = (y: number) => Array.from({ length: view.canvas.width }, (_, x) => pixels[(y * view.canvas.width + x) * 4 + 3]).some((alpha) => alpha > 0)

    ok(isPainted(row - 1), `${label(phone)}: row ${row - 1} above the surface is empty`)
    for (let y = row; y < Math.min(view.canvas.height, row + 20); y++) ok(!isPainted(y), `${label(phone)}: the surface covers the scene at row ${y}`)
  }
})

test('in portrait the Touch keys stand on the tabletop under the monitor, ↓ duck left and ↑ jump right, at least 48×48', () => {
  for (const phone of [...portraits, notchedPortrait]) {
    const view = phoneView(phone)
    const { desk, keys } = view.phone!

    for (const key of [keys.duck, keys.jump]) {
      ok(key.width >= 48 && key.height >= 48, `${label(phone)}: key ${JSON.stringify(key)}`)
      ok(inside(key, desk!.tabletop), `${label(phone)}: key off the tabletop`)
      for (const value of Object.values(key)) ok(isWhole(value / view.scale), `${label(phone)}: key edge ${value} off the desk pixel grid`)
    }

    ok(right(keys.duck) <= keys.jump.left, 'duck is left of jump')
  }
})

test('in landscape the monitor is centred and the glass and the chin are as large as fit the safe height with a key at each side', () => {
  for (const phone of [...landscapes, notchedLandscape]) {
    const view = phoneView(phone)
    const safe = safeRect(phone)
    const field = fieldOf(view)
    const { duck, jump } = view.phone!.keys

    equal(view.phone?.orientation, 'landscape')
    equal(view.phone?.desk, null)
    ok(Math.abs(view.glass.left + view.glass.width / 2 - phone.width / 2) <= view.scale, `${label(phone)}: glass not centred`)
    ok(inside(field, safe) && inside(view.glass, safe) && inside(view.chin, safe), `${label(phone)}: glass ${JSON.stringify(view.glass)} chin ${JSON.stringify(view.chin)}`)

    for (const key of [duck, jump]) {
      ok(key.width >= 48 && key.height >= 48, `${label(phone)}: key ${JSON.stringify(key)}`)
      ok(key.top >= phone.height / 2, `${label(phone)}: key above the lower half`)
      ok(!overlaps(key, view.glass), `${label(phone)}: key over the glass`)
    }

    ok(right(duck) <= view.glass.left && jump.left >= right(view.glass), 'duck left, jump right')
    const next = view.deviceScale + 1
    const glassToChin = (bottom(view.chin) - view.glass.top) / view.scale
    const glassPixels = view.glassPixels.right - view.glassPixels.left
    const sideRoom = (phone.width * phone.devicePixelRatio - next * glassPixels) / 2 / phone.devicePixelRatio

    ok(next * glassToChin > safe.height * phone.devicePixelRatio || sideRoom < 64 + Math.max(phone.safeArea.left, phone.safeArea.right), `${label(phone)}: ${next} would still fit`)
  }
})

test('at 844×390 the landscape field is larger than in the stage 7a view, at the scale the engineer chose (5 device px)', () => {
  const phone = landscapes[0]
  const view = phoneView(phone)

  equal(view.deviceScale, 5)
  ok(fieldOf(view).width > placeField(zoomedView(phone), fieldPixels).offset.width)
})

test('the back arrow, the field, the chin, the keys and Your stack never overlap and stay in the safe area', () => {
  for (const phone of [...portraits, ...landscapes, notchedPortrait, notchedLandscape]) {
    const view = phoneView(phone)
    const safe = safeRect(phone)
    const layout = view.phone!
    const field = fieldOf(view)

    deepEqual([layout.back.width, layout.back.height], [backArrowSize, backArrowSize])
    ok(backArrowSize >= 44)
    const parts = { back: layout.back, field, chin: view.chin, duck: layout.keys.duck, jump: layout.keys.jump }

    for (const [name, rect] of Object.entries({ ...parts, stack: view.stack })) ok(inside(rect, safe), `${label(phone)}: ${name} ${JSON.stringify(rect)}`)
    const names = Object.keys(parts) as (keyof typeof parts)[]

    for (const a of names) for (const b of names) if (a < b) ok(!overlaps(parts[a], parts[b]), `${label(phone)}: ${a} overlaps ${b}`)
    ok(!overlaps(layout.back, view.glass), `${label(phone)}: the back arrow covers the glass`)
    ok(view.chin.height >= 28 && view.chin.width >= 200, `${label(phone)}: chin ${JSON.stringify(view.chin)}`)
  }
})

test('in landscape Your stack is on the glass, on screen and clear of the chin', () => {
  for (const phone of [...landscapes, notchedLandscape]) {
    const view = phoneView(phone)

    equal(view.isStackOnGlass, true)
    ok(inside(view.stack, view.glass) && inside(view.stack, safeRect(phone)), label(phone))
    ok(!overlaps(view.stack, view.chin), label(phone))
    ok(inside(fieldOf(view), view.stack), `${label(phone)}: Your stack does not cover the field`)
  }
})
