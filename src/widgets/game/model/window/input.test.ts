import { deepEqual, equal } from 'node:assert/strict'
import { test } from 'vitest'

import { touchKeysState } from './input'

test('Touch keys: shown and live in a Phone view during play, in either orientation', () => {
  for (const orientation of ['portrait', 'landscape'] as const) {
    deepEqual(touchKeysState({ orientation, isOver: false, isStill: false }), { isShown: true, isInert: false, isLive: true })
  }
})

test('Touch keys: Your stack takes their place in portrait and leaves them inert in landscape', () => {
  deepEqual(touchKeysState({ orientation: 'portrait', isOver: true, isStill: false }), { isShown: false, isInert: true, isLive: false })
  deepEqual(touchKeysState({ orientation: 'landscape', isOver: true, isStill: false }), { isShown: true, isInert: true, isLive: false })
})

test('Touch keys: shown but inert on the still preview, in either orientation', () => {
  for (const orientation of ['portrait', 'landscape'] as const) {
    deepEqual(touchKeysState({ orientation, isOver: false, isStill: true }), { isShown: true, isInert: true, isLive: false })
  }
})

test('Touch keys: none outside the Phone view (a desktop), whatever the game does', () => {
  for (const isOver of [false, true]) {
    for (const isStill of [false, true]) {
      const state = touchKeysState({ orientation: null, isOver, isStill })

      equal(state.isShown, false)
      equal(state.isLive, false)
    }
  }
})
