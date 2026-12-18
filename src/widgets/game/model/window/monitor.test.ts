import { deepEqual, equal, ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

import { buildDesk } from '@/lib/pixel/desk'
import { contrastRatio } from '@/utils/contrast'

import { fieldPixels } from '../field/draw'
import { paintZoomedDesk, placeField, screenPalette, zoomedView, zoomedPose, type CssRect, type Viewport } from './monitor'

const desktops: Viewport[] = [
  { width: 1350, height: 900, devicePixelRatio: 1 },
  { width: 1350, height: 900, devicePixelRatio: 2 },
  { width: 1920, height: 1080, devicePixelRatio: 1 },
  { width: 1920, height: 1080, devicePixelRatio: 2 },
]
const phone: Viewport = { width: 390, height: 844, devicePixelRatio: 3 }
const label = ({ width, height, devicePixelRatio }: Viewport) => `${width}×${height} at ${devicePixelRatio}x`
const inside = (inner: CssRect, outer: CssRect) =>
  inner.left >= outer.left && inner.top >= outer.top && inner.left + inner.width <= outer.left + outer.width && inner.top + inner.height <= outer.top + outer.height
const screenOf = ({ width, height }: Viewport): CssRect => ({ left: 0, top: 0, width, height })

test('the screen palette is the light theme\'s field colours from globals.css, with readable ink', () => {
  const css = readFileSync(new URL('../../../../app/globals.css', import.meta.url), 'utf8')
  const light = /(?:^|\})html\{([^}]*)\}/m.exec(css)?.[1] ?? ''
  const variable = (name: string) => new RegExp(`${name}:([^;}]+)`).exec(light)?.[1].trim()

  equal(screenPalette.background, variable('--bg'))
  equal(screenPalette.ink, variable('--ink'))
  equal(screenPalette.muted, variable('--secondary'))
  equal(screenPalette.panel, variable('--pad'))
  ok(contrastRatio(screenPalette.ink, screenPalette.background) >= 4.5)
  ok(contrastRatio(screenPalette.ink, screenPalette.panel) >= 4.5)
})

test('the zoomed view faces the monitor straight on at a whole scale, whole device pixels per desk pixel', () => {
  for (const viewport of [...desktops, phone]) {
    const view = zoomedView(viewport)

    deepEqual({ yaw: view.camera.yaw, pitch: view.camera.pitch }, zoomedPose, label(viewport))
    ok(Number.isInteger(view.scale) && view.scale >= 1, `${label(viewport)}: scale ${view.scale}`)
    equal(view.deviceScale, view.scale * viewport.devicePixelRatio, label(viewport))
    ok(view.canvas.width * view.scale >= viewport.width && view.canvas.height * view.scale >= viewport.height, label(viewport))
  }
})

test('at the desktop sizes the whole monitor is inside the viewport, with the field larger than before', () => {
  const before = { 1: 2, 2: 5 } as Record<number, number>

  for (const viewport of desktops) {
    const view = zoomedView(viewport)

    ok(inside(view.monitor, screenOf(viewport)), `${label(viewport)}: ${JSON.stringify(view.monitor)}`)
    ok(inside(view.glass, view.monitor) && inside(view.chin, view.monitor), label(viewport))
    ok(view.deviceScale > before[viewport.devicePixelRatio], `${label(viewport)}: ${view.deviceScale}`)
  }

  equal(zoomedView(desktops[0]).scale, 3)
})

test('the field sits on whole desk pixels inside the glass, one art pixel per desk pixel', () => {
  for (const viewport of [...desktops, phone]) {
    const view = zoomedView(viewport)
    const { offset, fit } = placeField(view, fieldPixels)
    const field = { ...offset, left: view.glass.left + offset.left, top: view.glass.top + offset.top }

    ok(inside(field, view.glass), `${label(viewport)}: the field leaves the glass`)
    for (const value of [field.left, field.top, field.width, field.height])
      ok(Number.isInteger(value / view.scale), `${label(viewport)}: ${value} is not on the desk's pixel grid`)
    deepEqual(fit, {
      scale: view.deviceScale,
      width: fieldPixels.width * view.deviceScale,
      height: fieldPixels.height * view.deviceScale,
      cssWidth: field.width,
      cssHeight: field.height,
    })
  }
})

test('the glass under the field and one pixel round it is lit in the screen colour, with no face on it', () => {
  const lit = [0xff, 0xf9, 0xed]

  deepEqual(screenPalette.background, `#${lit.map((channel) => channel.toString(16)).join('')}`)

  for (const viewport of [desktops[0], desktops[2], phone]) {
    const view = zoomedView(viewport)
    const pixels = paintZoomedDesk(view.camera, view.canvas.width, view.canvas.height, 'awake')
    const { offset } = placeField(view, fieldPixels)
    const left = (view.glass.left + offset.left) / view.scale
    const top = (view.glass.top + offset.top) / view.scale
    const odd: string[] = []

    for (let y = top - 1; y <= top + fieldPixels.height; y++)
      for (let x = left - 1; x <= left + fieldPixels.width; x++) {
        const i = (x + y * view.canvas.width) * 4

        if (pixels[i] !== lit[0] || pixels[i + 1] !== lit[1] || pixels[i + 2] !== lit[2] || pixels[i + 3] !== 255) odd.push(`${x},${y}`)
      }

    deepEqual(odd.slice(0, 5), [], label(viewport))
  }

  ok(buildDesk('asleep', { screen: 'fff9ed' }).length < buildDesk('asleep').length)
})

test('the chin holds "game.exe" and two buttons of at least 24 CSS px', () => {
  for (const viewport of [...desktops, phone]) {
    const { chin } = zoomedView(viewport)

    ok(chin.height >= 28, `${label(viewport)}: chin ${chin.height}px tall`)
    ok(chin.width >= 200, `${label(viewport)}: chin ${chin.width}px wide`)
  }
})

test('Your stack shows on the glass at the desktop sizes and under the monitor on a phone, inside the viewport', () => {
  for (const viewport of desktops) {
    const view = zoomedView(viewport)

    ok(view.isStackOnGlass, label(viewport))
    deepEqual(view.stack, view.glass, label(viewport))
  }

  const view = zoomedView(phone)

  equal(view.isStackOnGlass, false)
  ok(inside(view.stack, screenOf(phone)))
  ok(view.stack.top >= view.monitor.top + view.monitor.height, 'Your stack covers the monitor')
  ok(view.stack.height >= 300, `only ${view.stack.height}px for Your stack`)
  equal(placeField(view, fieldPixels).offset.width, fieldPixels.width)
})
