import { deepEqual } from 'node:assert/strict'
import { test } from 'vitest'

import { reportHeroEvent, subscribeToHeroEvents, type HeroEvent } from './heroEvents'

test('every subscriber gets each reported event, in order, until it unsubscribes', () => {
  const focus: HeroEvent = { kind: 'case-focus', slug: 'payment-flow' }
  const close: HeroEvent = { kind: 'case-close', slug: 'ai-transcription' }
  const received: HeroEvent[][] = [[], []]
  const unsubscribe = received.map((events) => subscribeToHeroEvents((event) => events.push(event)))

  reportHeroEvent(focus)
  reportHeroEvent(close)
  deepEqual(received, [[focus, close], [focus, close]])

  unsubscribe[0]()
  reportHeroEvent(focus)
  deepEqual(received, [[focus, close], [focus, close, focus]])
  unsubscribe[1]()
})
