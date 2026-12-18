import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { localeAt } from './localeAt'

test('the first locale shows at the start, the second in the middle third, the last at the end', () => {
  equal(localeAt(0, 27, 3), 0)
  equal(localeAt(13, 27, 3), 1)
  equal(localeAt(27, 27, 3), 2)
})

test('the last step never runs past the last locale', () => {
  equal(localeAt(5, 5, 3), 2)
})
