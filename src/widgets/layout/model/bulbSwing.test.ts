import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { atRest, holdSwing, isAtRest, pushSwing, releaseSwing, stepSwing, swingRules, type Swing } from './bulbSwing'

const frame = 1 / 60

const simulate = (swing: Swing, seconds = 10) => {
  const angles: number[] = []
  let time = 0

  while (!isAtRest(swing) && time < seconds) {
    swing = stepSwing(swing, frame)
    angles.push(swing.angle)
    time += frame
  }

  return { angles, time, swing }
}

const halfSwings = (angles: number[]) => {
  const crossings: number[] = []
  const peaks: number[] = []
  let peak = 0

  angles.forEach((angle, i) => {
    peak = Math.max(peak, Math.abs(angle))

    if (i > 0 && Math.sign(angle) !== Math.sign(angles[i - 1]) && angle !== 0) {
      crossings.push(i * frame)
      peaks.push(peak)
      peak = 0
    }
  })
  return { crossings, peaks }
}

test('a push swings the bulb to both sides, each swing smaller, at a steady pace, and it comes to rest in 2–4 s', () => {
  const { angles, time, swing } = simulate(pushSwing(atRest, 1))

  ok(Math.max(...angles) > 0.3 && Math.min(...angles) < -0.1, 'swings to both sides')
  const { crossings, peaks } = halfSwings(angles)

  ok(crossings.length >= 4, `${crossings.length} half swings`)
  for (let i = 1; i < peaks.length; i++) ok(peaks[i] < peaks[i - 1], `half swing ${i} is not smaller`)
  const halves = crossings.slice(1).map((at, i) => at - crossings[i])

  for (const half of halves) ok(Math.abs(half - halves[0]) < 0.1 * halves[0], `half swing of ${half.toFixed(3)} s against ${halves[0].toFixed(3)} s`)
  ok(Math.abs(halves[0] * 2 - swingRules.naturalPeriod) < 0.15, 'about the natural period')
  ok(time >= 2 && time <= 4, `rests after ${time.toFixed(2)} s`)
  equal(swing, atRest)
})

test('a bulb at rest stays exactly still', () => {
  let swing: Swing = atRest

  for (let i = 0; i < 600; i++) swing = stepSwing(swing, frame)
  equal(swing, atRest)
  equal(stepSwing({ angle: 0.001, velocity: 0.001 }, frame), atRest, 'a tiny remainder snaps to rest, no jitter')
})

test('pushes in quick succession never pass the largest angle nor turn the bulb over, and it still comes to rest', () => {
  let seed = 7
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
  let swing: Swing = atRest

  for (let i = 0; i < 400; i++) {
    if (random() < 0.3) swing = pushSwing(swing, random() < 0.5 ? 1 : -1)
    swing = stepSwing(swing, random() * 0.05)
    ok(Math.abs(swing.angle) <= swingRules.maxAngle + 1e-9, `angle ${swing.angle}`)
  }

  ok(swingRules.maxAngle < Math.PI / 2)
  const end = simulate(swing, 6)

  for (const angle of end.angles) ok(Math.abs(angle) <= swingRules.maxAngle + 1e-9)
  equal(end.swing, atRest)
})

test('every push reaches at most the largest angle, from any state', () => {
  for (let angle = -swingRules.maxAngle; angle <= swingRules.maxAngle; angle += 0.05)
    for (const velocity of [-20, -2, 0, 2, 20]) {
      const { angles } = simulate(pushSwing({ angle, velocity }, 1), 1)

      for (const a of angles) ok(Math.abs(a) <= swingRules.maxAngle + 1e-9)
    }
})

test('a held bulb stays inside the swing range and swings from where it is let go', () => {
  equal(holdSwing(3).angle, swingRules.maxAngle)
  equal(holdSwing(-3).angle, -swingRules.maxAngle)
  equal(holdSwing(Number.NaN).angle, 0)
  const let_go = releaseSwing(0.4, 0)

  equal(let_go.angle, 0.4)
  const { angles, swing } = simulate(let_go)

  ok(angles[0] < 0.4 && Math.min(...angles) < -0.1, 'falls back through rest to the other side')
  equal(swing, atRest)
  const flung = simulate(releaseSwing(0.3, 50), 1)

  for (const angle of flung.angles) ok(Math.abs(angle) <= swingRules.maxAngle + 1e-9, 'a fling is capped')
})

test('a long or broken frame moves the bulb at most a short step', () => {
  const swing = pushSwing(atRest, 1)

  deepEqual(stepSwing(swing, Infinity), stepSwing(swing, swingRules.maxElapsed))
  deepEqual(stepSwing(swing, -1), stepSwing(swing, 0))
})
