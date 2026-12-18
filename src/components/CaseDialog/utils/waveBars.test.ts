import { deepEqual, equal } from 'node:assert/strict'
import { test } from 'vitest'

import { waveBars } from './waveBars'

test('the wave bars are the same on every render', () => {
  deepEqual(waveBars(27), waveBars(27))
})

test('the wave bars follow the fixed pattern, with delays cycling every five bars', () => {
  const bars = waveBars(6)

  equal(bars.length, 6)
  equal(bars[0].height, 41)
  equal(bars[1].height, 9 + (Math.sin(42) + 1) * 25 + Math.cos(13.4) * 7)
  deepEqual(
    bars.map((bar) => bar.delay),
    [-0, -0.1, -0.2, -0.30000000000000004, -0.4, -0],
  )
})
