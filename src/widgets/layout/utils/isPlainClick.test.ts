import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { isPlainClick } from './isPlainClick'

const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }

test('a primary click without modifiers is plain', () => {
  equal(isPlainClick(click), true)
})

test('a click with any modifier keeps the browser its meaning (new tab, window, download)', () => {
  for (const key of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const) equal(isPlainClick({ ...click, [key]: true }), false, key)
})

test('a middle or secondary click is not plain', () => {
  equal(isPlainClick({ ...click, button: 1 }), false)
  equal(isPlainClick({ ...click, button: 2 }), false)
})
