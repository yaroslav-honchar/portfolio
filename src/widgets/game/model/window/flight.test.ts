import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { catPose, deskProjection, monitorGlass, type DeskCamera, type DeskPose } from '@/lib/pixel/desk'

import {
  closedFlight,
  closeFlight,
  easeInOut,
  fadeStartScale,
  flightEnd,
  flightFrame,
  flightSeconds,
  openFlight,
  stepFlight,
  type Flight,
  type FlightFrame,
} from './flight'
import { paintZoomedDesk, zoomedView, type Viewport } from './monitor'

const viewport: Viewport = { width: 1350, height: 900, devicePixelRatio: 1 }
const view = zoomedView(viewport)
const desk: DeskPose = {
  camera: { yaw: 0.46, pitch: 0.405, zoom: 1, dx: 0, dy: 0 },
  canvas: { width: 320, height: 256 },
  rect: { left: 700.4, top: 170.2, width: 576, height: 460.8 },
}
const end = flightEnd(desk, view, viewport)
const opening = openFlight(closedFlight, end, false)

const cssPoint = (frame: { canvas: { width: number; height: number }; rect: { left: number; top: number; width: number }; camera: DeskCamera }, point: [number, number, number]) => {
  const [x, y] = deskProjection(frame.canvas.width, frame.canvas.height, frame.camera)(...point)
  const resolution = frame.rect.width / frame.canvas.width

  return [frame.rect.left + x * resolution, frame.rect.top + y * resolution]
}

const probes: [number, number, number][] = [
  [monitorGlass.x, monitorGlass.y, monitorGlass.z],
  [-21.75, 40.85, 18.2],
  [27, 4, 27],
  [-33, 20, 3],
]

const flyTo = (flight: Flight, progress: number) => {
  return stepFlight(flight, (progress - flight.progress) * flightSeconds)
}

test('ease-in-out starts and ends still, passes the middle, and is symmetric', () => {
  equal(easeInOut(0), 0)
  equal(easeInOut(1), 1)
  equal(easeInOut(0.5), 0.5)
  for (const t of [0.1, 0.25, 0.4, 0.7, 0.9]) ok(Math.abs(easeInOut(1 - t) - (1 - easeInOut(t))) < 1e-12, `${t}`)
  for (let t = 0; t < 1; t += 0.05) ok(easeInOut(t + 0.05) >= easeInOut(t))
  ok(easeInOut(0.05) < 0.01, 'slow start')
})

test('an opening flight lands in about half a second, open, then stays', () => {
  equal(opening.phase, 'opening')
  equal(opening.progress, 0)
  const half = stepFlight(opening, flightSeconds / 2)

  equal(half.phase, 'opening')
  ok(Math.abs(half.progress - 0.5) < 1e-12)
  const landed = stepFlight(half, flightSeconds)

  deepEqual(landed, { phase: 'open', progress: 1, end: null })
  equal(stepFlight(landed, 1), landed)
  equal(openFlight(landed, end, false), landed)
})

test('closing retraces the way back and lands closed; reduced motion opens and closes at once', () => {
  const open = stepFlight(opening, flightSeconds)
  const closing = closeFlight(open, end, false)

  equal(closing.phase, 'closing')
  equal(closing.end, end)
  equal(stepFlight(closing, flightSeconds), closedFlight)
  equal(closeFlight(closedFlight, end, false), closedFlight)
  deepEqual(openFlight(closedFlight, end, true), { phase: 'open', progress: 1, end: null })
  equal(closeFlight(open, end, true), closedFlight)
})

test('an interrupted flight turns back from where it is, on its own path, and ends in one state', () => {
  const mid = flyTo(opening, 0.3)
  const otherEnd = flightEnd(null, view, viewport)
  const back = closeFlight(mid, otherEnd, false)

  equal(back.phase, 'closing')
  equal(back.progress, mid.progress)
  equal(back.end, end, 'keeps the end it set out from')
  deepEqual(flightFrame(back, view, viewport), flightFrame(mid, view, viewport))
  equal(stepFlight(back, 10), closedFlight)
  const again = openFlight(flyTo(back, 0.2), otherEnd, false)

  equal(again.phase, 'opening')
  equal(again.end, end)
  equal(stepFlight(again, 10).phase, 'open')
  let flight: Flight = opening

  for (let i = 0; i < 20; i++) flight = stepFlight(i % 2 ? openFlight(flight, end, false) : closeFlight(flight, end, false), 0.013)
  flight = stepFlight(flight, 10)
  ok(flight.phase === 'open' || flight.phase === 'closed')
})

test('the first frame draws the computer exactly where the page desk shows it, on the page desk\'s pixel grid', () => {
  const frame = flightFrame(opening, view, viewport)
  const pageResolution = desk.rect.width / desk.canvas.width

  ok(Math.abs(frame.rect.width / frame.canvas.width - pageResolution) < 1e-9)
  const column = (frame.rect.left - desk.rect.left) / pageResolution
  const row = (frame.rect.top - desk.rect.top) / pageResolution

  ok(Math.abs(column - Math.round(column)) < 1e-9 && Math.abs(row - Math.round(row)) < 1e-9, `${column}, ${row}`)

  for (const point of probes) {
    const [x, y] = deskProjection(desk.canvas.width, desk.canvas.height, desk.camera)(...point)
    const [cx, cy] = cssPoint(frame, point)

    ok(Math.abs(cx - (desk.rect.left + x * pageResolution)) < 1e-6 && Math.abs(cy - (desk.rect.top + y * pageResolution)) < 1e-6, `${point}`)
  }

  equal(frame.opacity, 1)
  equal(frame.dim, 0)
})

test('the landed frame is the zoomed view itself, and the frames just before it converge on it', () => {
  const landed = flightFrame(stepFlight(opening, flightSeconds), view, viewport)

  equal(landed.camera, view.camera)
  deepEqual(landed.canvas, view.canvas)
  deepEqual(landed.rect, { left: 0, top: 0, width: view.canvas.width * view.scale, height: view.canvas.height * view.scale })
  equal(landed.dim, 1)
  const almost = flightFrame(flyTo(opening, 0.995), view, viewport)

  // Its grid is a hair off the landed one.
  ok(almost.canvas.width - view.canvas.width <= 2 && almost.canvas.height - view.canvas.height <= 2, JSON.stringify(almost.canvas))

  for (const point of probes) {
    const [ax, ay] = cssPoint(almost, point)
    const [lx, ly] = cssPoint(landed, point)

    ok(Math.hypot(ax - lx, ay - ly) < 0.05, `${point}: ${ax - lx}, ${ay - ly}`)
  }
})

test('every frame moves the computer a little, never jumps, and covers no more than the viewport', () => {
  let previous: FlightFrame | null = null

  for (let step = 0; step <= 30; step++) {
    const frame = flightFrame(flyTo(opening, step / 30), view, viewport)

    ok(frame.rect.left >= -frame.rect.width / frame.canvas.width && frame.rect.top >= -frame.rect.height / frame.canvas.height)
    ok(frame.canvas.width * frame.canvas.height <= (viewport.width * viewport.height) / (1.8 * 1.8), `${step}: ${frame.canvas.width}×${frame.canvas.height}`)
    const glass = cssPoint(frame, probes[0])

    if (previous) {
      const last = cssPoint(previous, probes[0])

      ok(Math.hypot(glass[0] - last[0], glass[1] - last[1]) < 60, `${step}`)
      ok(frame.dim >= previous.dim)
    }

    previous = frame
  }
})

test('from a desk out of view the zoomed view fades in from slightly smaller around the glass', () => {
  const scrolledAway = { ...desk, rect: { ...desk.rect, top: -900 } }
  const fade = flightEnd(scrolledAway, view, viewport)

  equal(fade.opacity, 0)
  deepEqual(flightEnd(null, view, viewport), fade)
  const first = flightFrame(openFlight(closedFlight, fade, false), view, viewport)

  equal(first.opacity, 0)
  const landed = flightFrame(stepFlight(openFlight(closedFlight, fade, false), 1), view, viewport)

  deepEqual(cssPoint(first, probes[0]).map(Math.round), cssPoint(landed, probes[0]).map(Math.round))
  const [fx] = cssPoint(first, probes[1])
  const [lx] = cssPoint(landed, probes[1])
  const [gx] = cssPoint(landed, probes[0])

  ok(Math.abs((fx - gx) / (lx - gx) - fadeStartScale) < 1e-6)
  equal(flightEnd({ ...desk, rect: { ...desk.rect, top: 900 - desk.rect.height * 0.6 } }, view, viewport).opacity, 1)
})

test('in the light theme the flight and the zoomed view draw the cat awake, as the page desk does', () => {
  equal(catPose('light', 0, true), 'awake')
  equal(catPose('dark', 0, true), 'asleep')
  // Once landed, only a tall viewport shows the cat.
  const tall = zoomedView({ width: 1350, height: 1900, devicePixelRatio: 1 })
  const frames = { 'mid-flight': flightFrame(flyTo(opening, 0.5), view, viewport), 'landed, tall viewport': { camera: tall.camera, canvas: tall.canvas } }

  for (const [name, { camera, canvas }] of Object.entries(frames)) {
    const awake = paintZoomedDesk(camera, canvas.width, canvas.height, 'awake')
    const asleep = paintZoomedDesk(camera, canvas.width, canvas.height, 'asleep')
    const changed = awake.filter((channel, i) => channel !== asleep[i]).length

    ok(changed > 0, `${name}: the open eyes show`)
  }
})
