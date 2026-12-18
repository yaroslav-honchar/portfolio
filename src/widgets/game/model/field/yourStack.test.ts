import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { technologies } from './tech'
import { stackCount, stackSummary, stackTiles } from './yourStack'

test('Your stack shows all 15 Technologies in display order, those in the saved stack highlighted', () => {
  const tiles = stackTiles(['Vite', 'React'])

  deepEqual(
    tiles.map((tile) => tile.technology),
    technologies,
  )
  deepEqual(
    tiles.filter((tile) => tile.isHighlighted).map((tile) => tile.technology),
    ['React', 'Vite'],
  )
  ok(stackTiles([]).every((tile) => !tile.isHighlighted))
  ok(stackTiles(technologies).every((tile) => tile.isHighlighted))
})

test('each tile has a spoken label saying whether its Technology is collected', () => {
  const labels = Object.fromEntries(stackTiles(['React']).map((tile) => [tile.technology, tile.label]))

  equal(labels.React, 'React, collected')
  equal(labels.Vite, 'Vite, not collected yet')
})

test('the count and the spoken summary name the highlighted share and the best score', () => {
  equal(stackCount([]), '0 of 15 collected')
  equal(stackCount(technologies), '15 of 15 collected')
  equal(
    stackSummary({ score: 12, best: 40, stack: ['Docker', 'Stripe', 'Claude'], collectedThisRun: ['Docker'] }),
    'Your stack: 3 of 15 collected, best score 40',
  )
})
