import { equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { blocksShown, LOAD_TICKS, phoneLoads } from './phoneLoads'

const [before, after] = phoneLoads

const gaps = (arrivals: number[]) => arrivals.map((arrival, i) => arrival - (arrivals[i - 1] ?? 0))

test('both phones load the same blocks; before ends with the demo, after a quarter sooner', () => {
  equal(before.arrivals.length, after.arrivals.length)
  equal(before.arrivals.at(-1), LOAD_TICKS)
  equal(after.arrivals.at(-1), LOAD_TICKS * 0.75)
})

test('before pauses longer than after ever does', () => {
  ok(Math.max(...gaps(before.arrivals)) > Math.max(...gaps(after.arrivals)))
})

test('a phone shows the blocks that have arrived by the tick', () => {
  equal(blocksShown(before, 0), 0)
  equal(blocksShown(before, 12), 2)
  equal(blocksShown(after, 12), 3)
  equal(blocksShown(after, LOAD_TICKS), after.arrivals.length)
})
