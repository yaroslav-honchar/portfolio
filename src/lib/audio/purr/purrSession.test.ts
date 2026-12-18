import { deepEqual, doesNotThrow, equal, ok } from 'node:assert/strict'
import { onTestFinished, test, vi } from 'vitest'

import { setSoundOn } from '@/lib/sound'

import { createPurrSession, envelope, levelAt, purrTiming, type LevelPoint, type PurrOutput } from './purrSession'

const { clickMs, fadeInMs, fadeOutMs, muteFadeMs, continueWithinMs, recordingMs } = purrTiming

vi.stubGlobal('localStorage', undefined)

const settle = () => new Promise((resolve) => setImmediate(resolve))

const purring = (options: { soundOn?: boolean; ready?: boolean; prepare?: () => Promise<void>; failOnCreate?: boolean; failOnPlay?: boolean } = {}) => {
  let now = 0
  let isReady = options.ready ?? true
  const log = { clockReads: 0, created: 0, prepared: 0, closed: 0, plays: [] as Array<{ atMs: number; offsetMs: number }>, shapes: 0 }
  const applied: Array<{ fromMs: number; levels: readonly LevelPoint[] }> = []
  const output: PurrOutput = {
    isReady: () => isReady,
    prepare() {
      log.prepared++
      return options.prepare?.() ?? Promise.resolve().then(() => void (isReady = true))
    },
    play(offsetSeconds, levels) {
      if (options.failOnPlay) throw new Error('not allowed')
      equal(levels[0].atMs, now, 'a play starts now')
      log.plays.push({ atMs: now, offsetMs: offsetSeconds * 1000 })
      applied.push({ fromMs: now, levels })
    },
    shape(levels) {
      equal(levels[0].atMs, now, 'a shape starts now')
      log.shapes++
      applied.push({ fromMs: now, levels })
    },
    close: () => void log.closed++,
  }

  setSoundOn(options.soundOn ?? true)
  const session = createPurrSession({
    createOutput: () => {
      log.created++
      if (options.failOnCreate) throw new Error('AudioContext is not defined')
      return output
    },
    now: () => {
      log.clockReads++
      return now
    },
  })

  onTestFinished(() => session.dispose())

  return {
    session,
    log,
    at(ms: number) {
      now = ms
    },
    click(ms: number) {
      now = ms
      session.click()
    },
    setSound(ms: number, on: boolean) {
      now = ms
      setSoundOn(on)
    },
    setReady(ready: boolean) {
      isReady = ready
    },
    levelAt(ms: number) {
      const current = applied.filter(({ fromMs }) => fromMs <= ms).at(-1)

      return current ? levelAt(current.levels, ms) : 0
    },
    positionAt(ms: number) {
      const play = log.plays.filter(({ atMs }) => atMs <= ms).at(-1)!

      return play.offsetMs + ms - play.atMs
    },
  }
}

const levelsOver = (purr: ReturnType<typeof purring>, fromMs: number, toMs: number, stepMs = 5) =>
  Array.from({ length: Math.floor((toMs - fromMs) / stepMs) + 1 }, (_, i) => purr.levelAt(fromMs + i * stepMs))

const assertSmooth = (levels: number[], stepMs = 5) => {
  const maxStep = stepMs / Math.min(fadeInMs, fadeOutMs, muteFadeMs) + 1e-9

  levels.forEach((level, i) => {
    ok(level >= 0 && level <= 1, `level ${level} out of 0–1`)
    if (i > 0) ok(Math.abs(level - levels[i - 1]) <= maxStep, `a jump from ${levels[i - 1]} to ${level} at sample ${i}`)
  })
}

test('the timings sit inside the agreed tolerances', () => {
  ok(Math.abs(clickMs - 2500) <= 200)
  ok(fadeInMs >= 200 && fadeInMs <= 400 && fadeOutMs >= 200 && fadeOutMs <= 400)
  ok(Math.abs(muteFadeMs - 300) <= 100)
  ok(Math.abs(continueWithinMs - 1000) <= 100)
})

test('a first click starts a session that purrs from the recording\'s start, fades in and out, and is silent 2.5 s later', () => {
  const purr = purring()

  purr.click(1000)
  equal(purr.session.endsAt(), 1000 + clickMs)
  deepEqual(purr.log.plays, [{ atMs: 1000, offsetMs: 0 }])
  const levels = levelsOver(purr, 1000, 1000 + clickMs)

  equal(levels[0], 0, 'starts from silence')
  equal(levels.at(-1), 0, 'silent at the end')
  equal(Math.max(...levels), 1, 'reaches the recording\'s own level')
  assertSmooth(levels)
  equal(purr.levelAt(1000 + fadeInMs), 1, 'full once the fade-in is over')
  equal(purr.levelAt(1000 + clickMs - fadeOutMs), 1, 'full until the fade-out')
})

test('a click while purring moves the end to 2.5 s after that click, with no second purr on top', () => {
  const purr = purring()

  purr.click(0)
  purr.click(1000)
  purr.click(1800)
  equal(purr.session.endsAt(), 1800 + clickMs)
  equal(purr.log.plays.length, 1, 'one play for the whole session')
  equal(purr.levelAt(2500), 1, 'still full where the first click would have faded')
  const levels = levelsOver(purr, 0, 1800 + clickMs)

  assertSmooth(levels)
  equal(levels.at(-1), 0)
})

test('clicks past the end of the recording end the purr with the recording, faded out, never looping', () => {
  const purr = purring()

  for (let ms = 0; ms < 20_000; ms += 400) if (ms < purr.session.endsAt() || ms === 0) purr.click(ms)
  equal(purr.session.endsAt(), recordingMs, 'ends with the recording')
  equal(purr.log.plays.length, 1, 'never restarted while it lasted')
  equal(purr.positionAt(recordingMs), recordingMs)
  const levels = levelsOver(purr, 0, recordingMs)

  assertSmooth(levels)
  equal(levels.at(-1), 0, 'silent at the recording\'s end')
})

test('clicks right up to the recording\'s end never make the fall steeper than the fade-out', () => {
  const purr = purring()

  for (let ms = 0; ms < recordingMs; ms += 400) purr.click(ms)
  for (const ms of [recordingMs - fadeOutMs + 10, recordingMs - 200, recordingMs - 100, recordingMs - 30, recordingMs - 5]) purr.click(ms)
  equal(purr.log.plays.length, 1)
  const levels = levelsOver(purr, 0, recordingMs, 1)

  levels.forEach((level, i) => {
    if (i > 0) ok(levels[i - 1] - level <= 1 / fadeOutMs + 1e-9, `a fall of ${levels[i - 1] - level} per ms at ${i} ms`)
  })
  equal(levels.at(-1), 0)
})

test('the level never goes above the recording\'s own level', () => {
  const purr = purring()

  for (const ms of [0, 100, 150, 2200, 2400, 4000, 4500, 4700]) purr.click(ms)
  ok(levelsOver(purr, 0, 8000, 1).every((level) => level <= 1))
  for (const from of [0, 0.3, 0.9, 1])
    for (const left of [50, 300, 700, 2500]) ok(envelope(0, from, left).every(({ level }) => level >= 0 && level <= 1))
})

test('a click during the fade-out rises from the current level to full and carries on from the same place', () => {
  const purr = purring()

  purr.click(0)
  const clickAt = clickMs - fadeOutMs / 2
  const before = purr.levelAt(clickAt)

  ok(before > 0 && before < 1, 'fading')
  purr.click(clickAt)
  equal(purr.log.plays.length, 1, 'no restart: the same play continues')
  equal(purr.levelAt(clickAt), before, 'no drop at the click')
  ok(purr.levelAt(clickAt + 20) > before, 'rising at once')
  equal(purr.levelAt(clickAt + fadeInMs), 1)
  equal(purr.session.endsAt(), clickAt + clickMs)
  assertSmooth(levelsOver(purr, 0, clickAt + clickMs))
})

test('a click less than 1 s after the purr went silent continues from that place, fading in', () => {
  const purr = purring()

  purr.click(0)
  purr.click(continueWithinMs + clickMs - 1)
  deepEqual(purr.log.plays[1], { atMs: continueWithinMs + clickMs - 1, offsetMs: clickMs })
  equal(purr.levelAt(continueWithinMs + clickMs - 1), 0, 'fades in from silence')
  equal(purr.session.endsAt(), continueWithinMs + 2 * clickMs - 1)
})

test('a click more than 1 s after the purr went silent starts from the beginning', () => {
  const purr = purring()

  purr.click(0)
  purr.click(clickMs + continueWithinMs + 1)
  equal(purr.log.plays[1].offsetMs, 0)
  equal(purr.levelAt(clickMs + continueWithinMs + 1), 0)
})

test('a purr that went silent at the recording\'s end, or with less than a click\'s purr left, starts from the beginning', () => {
  const purr = purring()

  for (let ms = 0; ms < recordingMs; ms += 400) purr.click(ms)
  purr.click(recordingMs + 100)
  equal(purr.log.plays.at(-1)!.offsetMs, 0)
  equal(purr.session.endsAt(), recordingMs + 100 + clickMs, 'a whole purr')
})

test('turning sound off mid-purr fades it out in about 0.3 s while the session runs on', () => {
  const purr = purring()

  purr.click(0)
  purr.setSound(1000, false)
  assertSmooth(levelsOver(purr, 0, 3000))
  ok(purr.levelAt(1000 + muteFadeMs - 50) > 0)
  equal(purr.levelAt(1000 + muteFadeMs), 0)
  equal(purr.session.endsAt(), clickMs, 'the session keeps its end')
  purr.click(1500)
  equal(purr.session.endsAt(), 1500 + clickMs, 'clicks still extend it')
  equal(purr.levelAt(2000), 0, 'silently')
})

test('with sound off a click runs a silent session with the same timing and makes no audio', () => {
  const purr = purring({ soundOn: false })

  purr.click(0)
  equal(purr.session.endsAt(), clickMs)
  purr.click(1000)
  equal(purr.session.endsAt(), 1000 + clickMs)
  deepEqual({ created: purr.log.created, prepared: purr.log.prepared }, { created: 0, prepared: 0 }, 'nothing is made or downloaded')
})

test('sound turned on during a silent session waits for the next click, which purrs from the session\'s place', () => {
  const purr = purring({ soundOn: false })

  purr.click(0)
  purr.setSound(500, true)
  equal(purr.log.plays.length, 0)
  purr.click(1200)
  deepEqual(purr.log.plays, [{ atMs: 1200, offsetMs: 1200 }])
  equal(purr.levelAt(1200), 0, 'fading in')
  equal(purr.session.endsAt(), 1200 + clickMs)
})

test('the recording is prepared from the first click with sound on, and a session waiting for it purrs from where it is', async () => {
  let finish = () => {}

  const purr = purring({ ready: false, prepare: () => new Promise<void>((resolve) => (finish = resolve)) })

  equal(purr.log.created, 0)
  purr.click(0)
  deepEqual({ created: purr.log.created, prepared: purr.log.prepared }, { created: 1, prepared: 1 })
  purr.at(300)
  purr.setReady(true)
  finish()
  await settle()
  deepEqual(purr.log.plays, [{ atMs: 300, offsetMs: 300 }])
  equal(purr.levelAt(300), 0, 'fades in from silence')
  assertSmooth(levelsOver(purr, 300, purr.session.endsAt()))
  purr.click(5000)
  equal(purr.log.prepared, 1, 'a ready recording is not prepared again')
})

test('a prepare left pending (a resume the browser never settles) does not block later clicks: each asks again, and one that works purrs once', async () => {
  const finishes: Array<() => void> = []
  const purr = purring({ ready: false, prepare: () => new Promise<void>((resolve) => finishes.push(resolve)) })

  purr.click(0)
  purr.click(200)
  purr.click(400)
  equal(purr.log.prepared, 3, 'every click asks again')
  purr.at(450)
  purr.setReady(true)
  finishes[2]()
  await settle()
  deepEqual(purr.log.plays, [{ atMs: 450, offsetMs: 450 }])
  purr.at(600)
  finishes[0]()
  await settle()
  equal(purr.log.plays.length, 1)
})

test('a recording ready too late for the session, or after sound went off, stays silent', async () => {
  for (const late of ['near the end', 'sound off'] as const) {
    let finish = () => {}

    const purr = purring({ ready: false, prepare: () => new Promise<void>((resolve) => (finish = resolve)) })

    purr.click(0)
    if (late === 'sound off') purr.setSound(100, false)
    purr.at(late === 'near the end' ? clickMs - 100 : 200)
    purr.setReady(true)
    finish()
    await settle()
    equal(purr.log.plays.length, 0, late)
  }
})

test('blocked audio, a failed download or a refused play never throw and the next click tries again', async () => {
  const missing = purring({ failOnCreate: true })

  doesNotThrow(() => missing.click(0))
  equal(missing.session.endsAt(), clickMs, 'the session still runs')
  missing.click(100)
  equal(missing.log.created, 2)

  const failing = purring({ ready: false, prepare: () => Promise.reject(new Error('network')) })

  failing.click(0)
  await settle()
  failing.click(100)
  await settle()
  equal(failing.log.prepared, 2)
  equal(failing.log.plays.length, 0)

  const refused = purring({ failOnPlay: true })

  doesNotThrow(() => refused.click(0))
  doesNotThrow(() => refused.click(100))
  equal(refused.levelAt(500), 0)
})

test('dispose closes the output and stops following the Sound setting', () => {
  const purr = purring()

  purr.click(0)
  purr.session.dispose()
  equal(purr.log.closed, 1)
  const { clockReads } = purr.log

  purr.setSound(1000, false)
  equal(purr.log.clockReads, clockReads, 'a sound change no longer reaches it')
  purr.setSound(2000, true)
  purr.click(5000)
  equal(purr.log.plays.length, 1, 'a disposed session never purrs')
})
