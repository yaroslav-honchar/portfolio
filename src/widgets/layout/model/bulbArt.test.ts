import { deepEqual, equal, match, notEqual, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { bulbCord, bulbFrame, bulbHitArea, bulbPixel, bulbReach, bulbTones, snapAngle, type BulbFrame } from './bulbArt'
import { swingRules } from './bulbSwing'

const degrees = (value: number) => (value * Math.PI) / 180

const pixelsOf = (frame: BulbFrame) => {
  const pixels = new Map<string, string>()

  for (const tone of bulbTones)
    for (const [, x, y, w] of frame.paths[tone].matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
      for (let i = 0; i < Number(w); i++) {
        const key = `${Number(x) + i},${y}`

        ok(!pixels.has(key), `pixel ${key} drawn twice`)
        pixels.set(key, tone)
      }

  return pixels
}

const drawnAngles = () => {
  const angles = new Set<number>()

  for (let angle = -swingRules.maxAngle; angle <= swingRules.maxAngle; angle += 0.002) angles.add(snapAngle(angle))
  return [...angles]
}

test('paths hold only whole art pixels: one rectangle per run, nothing else', () => {
  for (const angle of drawnAngles()) {
    const frame = bulbFrame(angle)

    for (const tone of bulbTones) match(frame.paths[tone], /^(M\d+ \d+h\d+v1h-\d+z)*$/, `${tone} at ${angle}`)
    ok(Number.isInteger(frame.width) && Number.isInteger(frame.height))
    ok(Number.isInteger(frame.left), 'the picture starts on a whole CSS pixel')
  }
})

test('the picture keeps its size at every angle and holds the whole bulb', () => {
  const rest = bulbFrame(0)
  const restCount = pixelsOf(rest).size

  for (const angle of drawnAngles()) {
    const frame = bulbFrame(angle)

    equal(frame.width, rest.width)
    equal(frame.height, rest.height)
    equal(frame.left, rest.left)
    const pixels = pixelsOf(frame)

    for (const key of pixels.keys()) {
      const [x, y] = key.split(',').map(Number)

      ok(x >= 0 && x < frame.width && y >= 0 && y < frame.height)
    }

    ok(Math.abs(pixels.size - restCount) < restCount * 0.12, `at ${angle}: ${pixels.size} pixels, ${restCount} at rest`)
    for (const tone of ['glass', 'line', 'filament'] as const) ok(frame.paths[tone].length > 0, `${tone} missing at ${angle}`)
  }
})

test('the cord hangs from the middle of the top row and stays unbroken while it swings', () => {
  for (const angle of drawnAngles()) {
    const frame = bulbFrame(angle)
    const pixels = pixelsOf(frame)
    const middle = (frame.width - 1) / 2

    equal(pixels.get(`${middle},0`), 'line', `the cord leaves its hook at ${angle}`)
    equal(frame.left + middle * bulbPixel + bulbPixel / 2, 0)

    for (let row = 0; row < bulbCord - 1; row++) {
      const here = [...pixels].filter(([key, tone]) => tone === 'line' && key.endsWith(`,${row}`)).map(([key]) => Number(key.split(',')[0]))
      const below = [...pixels].filter(([key, tone]) => tone === 'line' && key.endsWith(`,${row + 1}`)).map(([key]) => Number(key.split(',')[0]))

      ok(here.some((x) => below.some((b) => Math.abs(b - x) <= 1)), `cord breaks below row ${row} at ${angle}`)
    }
  }
})

test('the drawn angle moves the glass in whole art pixels and rests at exactly 0', () => {
  const length = bulbReach / bulbPixel

  for (const angle of drawnAngles()) {
    const across = length * Math.sin(angle)

    ok(Math.abs(across - Math.round(across)) < 1e-9)
  }

  equal(snapAngle(degrees(0.4)), 0)
  ok(drawnAngles().length >= 2 * Math.floor(length * Math.sin(swingRules.maxAngle)) + 1)
})

test('at rest the cord, cap, outline and glow are mirror-symmetric', () => {
  const rest = bulbFrame(0)
  const pixels = pixelsOf(rest)

  for (const [key, tone] of pixels) {
    const [x, y] = key.split(',').map(Number)

    if (tone !== 'shine' && tone !== 'filament' && tone !== 'glass') equal(pixels.get(`${rest.width - 1 - x},${y}`), tone, `${tone} at ${key}`)
  }
})

test('hung from the header\'s bottom edge, the bulb and its tap area stay below it at every angle', () => {
  for (const angle of drawnAngles()) {
    const frame = bulbFrame(angle)
    const topRow = [...pixelsOf(frame)].filter(([key]) => key.endsWith(',0'))

    deepEqual(topRow, [[`${(frame.width - 1) / 2},0`, 'line']], `at ${angle}`)
  }

  ok(bulbHitArea.top > 0, 'the tap area starts below the header')
})

test('the tap area covers the cord and the glass at rest: at least 24 CSS px wide with a pointer, 44 × 44 on touch reaching at most 14px right of the cord', () => {
  const { pointer, touch, top, height } = bulbHitArea

  ok(pointer.width >= 24 && height >= 24)
  ok(pointer.width <= 32, 'with a pointer it stays about the size of the bulb')
  ok(touch.width >= 44 && height >= 44)
  ok(touch.left + touch.width <= 14)
  const rest = bulbFrame(0)
  const drawn = [...pixelsOf(rest)].filter(([, tone]) => tone === 'glass' || tone === 'line').map(([key]) => key.split(',').map(Number))

  for (const [column, row] of drawn) {
    const [x, y] = [rest.left + column * bulbPixel, row * bulbPixel]

    for (const { left, width } of [pointer, touch]) ok(x >= left && x + bulbPixel <= left + width, `column ${column} outside a tap area ${width}px wide`)
    if (row >= 2) ok(y >= top, `row ${row} above the tap area`)
    ok(y + bulbPixel <= top + height, `row ${row} below the tap area`)
  }
})

test('the tone order is one list: every tone once, and every frame has a path for each', () => {
  equal(new Set(bulbTones).size, bulbTones.length)
  deepEqual(Object.keys(bulbFrame(0).paths).sort(), [...bulbTones].sort())
})

test('frames are cached by snapped angle', () => {
  equal(bulbFrame(degrees(10)), bulbFrame(snapAngle(degrees(10))))
  notEqual(bulbFrame(degrees(10)), bulbFrame(degrees(-10)))
})
