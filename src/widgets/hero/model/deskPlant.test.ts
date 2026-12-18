import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { buildDesk } from '@/lib/pixel/desk'

import { plantSway, plantSwayLimit, plantWiggleMs } from './deskPlant'

test('the plant wiggles briefly within a fixed size and rests where it stood', () => {
  const sways = Array.from({ length: plantWiggleMs / 10 + 50 }, (_, i) => plantSway(i * 10))

  ok(sways.some((sway) => sway > 0) && sways.some((sway) => sway < 0), 'swings both ways')

  for (const sway of sways) {
    ok(Math.abs(sway) <= plantSwayLimit)
    ok(Number.isInteger(sway * 2), `${sway} is not a half-cm step`)
  }

  equal(plantSway(0), 0)
  for (const msAgo of [plantWiggleMs, plantWiggleMs + 1, 60_000, Infinity, -5]) equal(plantSway(msAgo), 0)
})

test('the plant sway moves only the leaves, never the pot, and none at rest', () => {
  const rest = buildDesk('awake').filter((box) => box.part === 'Plant')
  const leaning = buildDesk('awake', { plantSway: plantSwayLimit }).filter((box) => box.part === 'Plant')

  deepEqual(buildDesk('awake', { plantSway: 0 }), buildDesk('awake'))
  const moved = leaning.filter((box, i) => box.x !== rest[i].x)

  ok(moved.length > 10, 'the leaves lean')
  for (const box of moved) ok(box.y > 11.9, 'only leaves above the soil lean')
  for (const [i, box] of leaning.entries()) ok(Math.abs(box.x - rest[i].x) <= Math.ceil(plantSwayLimit))
})
