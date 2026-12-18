import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { wrapFocus } from './focusWrap'

test('Tab on the last control wraps to the first', () => {
  equal(wrapFocus(5, 4, false), 0)
})

test('Shift+Tab on the first control wraps to the last', () => {
  equal(wrapFocus(5, 0, true), 4)
})

test('Tab and Shift+Tab between controls are left to the browser', () => {
  equal(wrapFocus(5, 0, false), null)
  equal(wrapFocus(5, 2, false), null)
  equal(wrapFocus(5, 2, true), null)
  equal(wrapFocus(5, 4, true), null)
})

test('focus on none of the controls goes to the first on Tab and to the last on Shift+Tab', () => {
  equal(wrapFocus(5, -1, false), 0)
  equal(wrapFocus(5, -1, true), 4)
})

test('an index past the last control counts as focus on none of them', () => {
  equal(wrapFocus(5, 7, false), 0)
  equal(wrapFocus(5, 7, true), 4)
})

test('a single control keeps focus in both directions', () => {
  equal(wrapFocus(1, 0, false), 0)
  equal(wrapFocus(1, 0, true), 0)
})

test('no controls: the browser moves focus', () => {
  equal(wrapFocus(0, -1, false), null)
})
