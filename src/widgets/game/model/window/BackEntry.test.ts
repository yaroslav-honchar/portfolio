import { deepEqual, equal } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import { BackEntry } from './BackEntry'

afterEach(() => {
  vi.unstubAllGlobals()
})

const fakeHistory = () => {
  const log: string[] = []
  let length = 1
  let index = 0
  let pendingBacks = 0

  const routerState = { tree: 'the router keeps its own here' }

  vi.stubGlobal('history', {
    state: routerState,
    pushState: (state: unknown, _title: string, url?: string) => {
      equal(state, routerState, 'the entry keeps the current state')
      equal(url, undefined, 'at the same address')
      length = index + 2
      index += 1
      log.push('push')
    },
    back: () => {
      pendingBacks += 1
      log.push('back')
    },
  })

  return {
    log,
    userBack: () => {
      index = Math.max(0, index - 1)
    },
    land: () => {
      const pops = pendingBacks

      index = Math.max(0, index - pendingBacks)
      pendingBacks = 0
      return pops
    },
    entriesAfterStart: () => index,
    length: () => length,
  }
}

test('opening pushes one entry and the system back closes the game, leaving no entry', () => {
  const history = fakeHistory()
  const entry = new BackEntry()

  entry.open()
  entry.open()
  deepEqual(history.log, ['push'])
  history.userBack()
  equal(entry.popped(), 'close')
  let ran = false

  entry.leave(() => (ran = true))
  equal(ran, true)
  deepEqual(history.log, ['push'])
  equal(history.entriesAfterStart(), 0)
})

test('closing another way goes back once, and a follow-up waits until that back has landed', () => {
  const history = fakeHistory()
  const entry = new BackEntry()

  entry.open()
  entry.leave()
  const done: string[] = []

  entry.leave(() => done.push('navigate'))
  deepEqual(history.log, ['push', 'back'])
  deepEqual(done, [])
  equal(history.land(), 1)
  equal(entry.popped(), 'nothing')
  deepEqual(done, ['navigate'])
  equal(history.entriesAfterStart(), 0)
})

test('opening and closing several times leaves the history as it was', () => {
  const history = fakeHistory()
  const entry = new BackEntry()

  for (let i = 0; i < 3; i++) {
    entry.open()
    entry.leave()
    history.land()
    equal(entry.popped(), 'nothing')
  }

  equal(history.entriesAfterStart(), 0)
  equal(entry.popped(), 'nothing')
})

test('an opening while the last entry is still being removed pushes only after that removal lands', () => {
  const history = fakeHistory()
  const entry = new BackEntry()

  entry.open()
  entry.leave()
  entry.open()
  deepEqual(history.log, ['push', 'back'])
  history.land()
  equal(entry.popped(), 'nothing')
  deepEqual(history.log, ['push', 'back', 'push'])
  equal(history.entriesAfterStart(), 1)
  history.userBack()
  equal(entry.popped(), 'close')
})

test('a close while the removal is under way drops a pending opening', () => {
  const history = fakeHistory()
  const entry = new BackEntry()

  entry.open()
  entry.leave()
  entry.open()
  entry.leave()
  history.land()
  entry.popped()
  deepEqual(history.log, ['push', 'back'])
  equal(history.entriesAfterStart(), 0)
})

test('without an entry (a desktop) leaving runs the follow-up at once and touches no history', () => {
  const history = fakeHistory()
  const entry = new BackEntry()
  let ran = 0

  entry.leave(() => ran++)
  entry.leave()
  equal(ran, 1)
  deepEqual(history.log, [])
  equal(entry.popped(), 'nothing')
})
