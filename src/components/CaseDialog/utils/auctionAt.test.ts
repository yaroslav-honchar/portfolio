import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { AUCTION_BIDS, auctionAt } from './auctionAt'

const steps = Array.from({ length: AUCTION_BIDS.length + 1 }, (_, step) => auctionAt(step))

test('the countdown runs down to zero, one second a step', () => {
  deepEqual(steps.map(({ secondsLeft }) => secondsLeft), [5, 4, 3, 2, 1, 0])
})

test('every bid is higher than the one before until the time is up', () => {
  for (let i = 1; i < AUCTION_BIDS.length; i++) ok(steps[i].bid > steps[i - 1].bid, `step ${i}`)
})

test('the auction ends sold at the highest bid, and only then', () => {
  deepEqual(steps.map(({ isSold }) => isSold), [false, false, false, false, false, true])
  equal(steps.at(-1)?.bid, Math.max(...AUCTION_BIDS))
})
