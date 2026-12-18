import { deepEqual, equal, ok } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import { flightEnd, flightSeconds } from './flight'
import { FlightDriver } from './FlightDriver'
import { zoomedView, type Viewport } from './monitor'

const viewport: Viewport = { width: 1350, height: 900, devicePixelRatio: 1 }
const view = zoomedView(viewport)
const end = flightEnd(
  { camera: { yaw: 0.46, pitch: 0.405, zoom: 1, dx: 0, dy: 0 }, canvas: { width: 320, height: 256 }, rect: { left: 616, top: 152, width: 702, height: 561.6 } },
  view,
  viewport,
)
const frameMs = (flightSeconds * 1000) / 10

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const setup = () => {
  let now = 0
  let next = 1
  const pending = new Map<number, (now: number) => void>()

  vi.stubGlobal('requestAnimationFrame', (callback: (now: number) => void) => (pending.set(next, callback), next++))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void pending.delete(id))
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const events: string[] = []
  const driver = new FlightDriver({
    paint: () => events.push('paint'),
    setDeskAway: (isAway) => events.push(isAway ? 'desk away' : 'desk back'),
    landed: () => events.push('landed'),
    closed: () => events.push('closed'),
  })

  const frames = (count: number) => {
    for (let i = 0; i < count; i++) {
      now += frameMs
      const callbacks = [...pending.values()]

      pending.clear()
      for (const callback of callbacks) callback(now)
    }
  }

  return { driver, events, frames, pendingFrames: () => pending.size }
}

test('opening hides the page desk, paints each frame and lands open once', () => {
  const { driver, events, frames, pendingFrames } = setup()

  driver.open(end, false)
  deepEqual(events, ['desk away', 'paint'])
  frames(20)
  equal(driver.flight().phase, 'open')
  equal(events.filter((event) => event === 'landed').length, 1)
  equal(events.at(-1), 'landed')
  equal(pendingFrames(), 0, 'no frames once landed')
})

test('closing flies back, shows the desk, closes, then runs its after — in that order', () => {
  const { driver, events, frames } = setup()

  driver.open(end, false)
  frames(20)
  events.length = 0
  driver.close(end, false, () => events.push('after'))
  frames(20)
  equal(driver.flight().phase, 'closed')
  deepEqual(events.slice(-3), ['desk back', 'closed', 'after'])
  equal(events.filter((event) => event === 'after').length, 1)
})

test('a close during the opening turns back from where it is and lands closed', () => {
  const { driver, events, frames } = setup()

  driver.open(end, false)
  frames(3)
  const progress = driver.flight().progress

  driver.close(flightEnd(null, view, viewport), false)
  equal(driver.flight().phase, 'closing')
  equal(driver.flight().progress, progress)
  equal(driver.flight().end, end, 'retraces its own path')
  frames(3)
  equal(driver.flight().phase, 'closed', 'back in as long as it flew out')
  ok(!events.includes('landed'))
  deepEqual(events.slice(-2), ['desk back', 'closed'])
})

test('a second close while closing keeps the latest after; a close when closed does nothing', () => {
  const { driver, frames } = setup()

  driver.open(end, true)
  const done: string[] = []

  driver.close(end, false, () => done.push('first'))
  frames(2)
  driver.close(end, false, () => done.push('stack link'))
  driver.close(end, false)
  frames(20)
  deepEqual(done, ['stack link'])
  driver.close(end, false, () => done.push('late'))
  frames(20)
  deepEqual(done, ['stack link'])
})

test('opening again during a close turns forward and drops the close\'s after', () => {
  const { driver, events, frames } = setup()

  driver.open(end, true)
  const done: string[] = []

  driver.close(end, false, () => done.push('after'))
  frames(2)
  events.length = 0
  driver.open(end, false)
  ok(!events.includes('desk away'), 'the desk is already away')
  frames(20)
  equal(driver.flight().phase, 'open')
  deepEqual(done, [])
})

test('reduced motion opens and closes at once, with no frames', () => {
  const { driver, events, pendingFrames } = setup()

  driver.open(end, true)
  deepEqual(events, ['desk away', 'paint', 'landed'])
  driver.close(end, true)
  deepEqual(events.slice(3), ['desk back', 'closed'])
  equal(pendingFrames(), 0)
})

test('dispose mid-flight stops the frames, shows the desk and drops the after; the driver opens again later', () => {
  const { driver, events, frames, pendingFrames } = setup()

  driver.open(end, true)
  const done: string[] = []

  driver.close(end, false, () => done.push('after'))
  frames(2)
  events.length = 0
  driver.dispose()
  deepEqual(events, ['desk back'])
  equal(driver.flight().phase, 'closed')
  equal(pendingFrames(), 0)
  frames(20)
  deepEqual(done, [])
  driver.dispose()
  deepEqual(events, ['desk back'], 'a closed driver has nothing to undo')
  driver.open(end, false)
  frames(20)
  equal(driver.flight().phase, 'open')
})
