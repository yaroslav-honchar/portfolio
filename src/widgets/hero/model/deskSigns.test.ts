import { deepEqual, equal, match, notEqual, ok, throws } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'

import type { CatPose } from '@/lib/pixel/desk'

import { pixelWord } from '@/lib/pixel'

import { isCatInView, releaseGapMs, signLooks, signOf, signPoolSize, SignQueue, signStyle, type Release, type SignKind } from './deskSigns'

const poses: CatPose[] = ['awake', 'blink', 'asleep', 'smile']

const seeded = (seed: number) => {
  let a = seed

  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const fakeClock = () => {
  const clock = { time: 0, timer: null as { at: number; callback: () => void } | null }

  return Object.assign(clock, {
    now: () => clock.time,
    schedule: (callback: () => void, ms: number) => {
      const timer = { at: clock.time + ms, callback }

      clock.timer = timer

      return () => {
        if (clock.timer === timer) clock.timer = null
      }
    },
  })
}

const queueOn = (signAt: (ms: number) => SignKind | null) => {
  const clock = fakeClock()
  const releases: Release[] = []
  const queue = new SignQueue({ clock, signAt, onRelease: (release) => releases.push(release) })

  return { clock, releases, queue }
}

const run = (signAt: (ms: number) => SignKind | null, untilMs: number, events: number[] = []) => {
  const { clock, releases, queue } = queueOn(signAt)
  const pending = [...events].sort((a, b) => a - b)

  queue.update()

  while (true) {
    const timerAt = clock.timer!.at
    const isEvent = pending.length > 0 && pending[0] < timerAt
    const now = isEvent ? pending.shift()! : timerAt

    if (now > untilMs) return releases
    clock.time = now
    if (isEvent) queue.update()
    else clock.timer!.callback()
  }
}

const times = (releases: Release[]) => releases.map(({ at }) => at)
const kinds = (releases: Release[]) => releases.map(({ kind }) => kind)
const isRising = ({ kind, at }: Release, ms: number) => ms > at && ms < at + signLooks[kind].riseMs

const randomRuns = () => {
  return Array.from({ length: 40 }, (_, seed) => {
    const random = seeded(seed + 1)
    const changes = Array.from({ length: 30 }, () => ({ at: random() * 60000, sign: (['note', 'z', null] as const)[Math.floor(random() * 3)] }))

    changes.sort((a, b) => a.at - b.at)
    const signAt = (ms: number) => changes.findLast(({ at }) => at <= ms)?.sign ?? 'z'

    return run(signAt, 60000, changes.map(({ at }) => at))
  })
}

// Models only a linear path without sway, as the Z's is.
const boxAt = (release: Release, ms: number) => {
  const style = signStyle(release)
  const phase = (ms - release.at) / parseFloat(style['--rise'])
  const { width, height } = pixelWord(signLooks[release.kind].glyph)
  const x0 = Number(style['--x0'])
  const x = x0 + (Number(style['--x1']) - x0) * phase

  return { x, y: Number(style['--climb']) * phase, width, height }
}

const intersect = (a: ReturnType<typeof boxAt>, b: ReturnType<typeof boxAt>) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

test('the queue releases the sign of the current state about every 2 s, and nothing while there is none', () => {
  for (const sign of ['note', 'z'] as const) {
    const releases = run(() => sign, 10000)

    deepEqual(times(releases), [0, 2000, 4000, 6000, 8000, 10000])
    ok(releases.every(({ kind }) => kind === sign))
  }

  deepEqual(run(() => null, 10000, [1000, 3500]), [])
})

test('the sign is chosen at release: a note while purring, whatever the pose; a Z while the cat sleeps; else none', () => {
  for (const pose of poses) {
    equal(signOf({ pose, isPurring: true }), 'note', pose)
    equal(signOf({ pose, isPurring: false }), pose === 'asleep' ? 'z' : null, pose)
  }
})

test('releases are never less than 2 s apart, also around changes of state, clicks and switches', () => {
  for (const releases of randomRuns())
    for (let i = 1; i < releases.length; i++) ok(releases[i].at - releases[i - 1].at >= releaseGapMs, `${releases[i - 1].at} → ${releases[i].at}`)
})

test('while a state with a sign lasts, the next release comes 2 s after the last, whatever the change before it', () => {
  const signAt = (ms: number): SignKind => (ms >= 3000 && ms < 9000 ? 'note' : 'z')
  const releases = run(signAt, 14000, [3000])

  deepEqual(times(releases), [0, 2000, 4000, 6000, 8000, 10000, 12000, 14000])
  deepEqual(kinds(releases), ['z', 'z', 'note', 'note', 'note', 'z', 'z', 'z'])
})

test('a click on the sleeping cat leaves the rising Z\'s alone, and a note follows within 2 s of it', () => {
  const clickAt = 2500
  const releases = run((ms) => (ms >= clickAt ? 'note' : 'z'), 8000, [clickAt])
  const zs = releases.filter(({ kind }) => kind === 'z')

  deepEqual(times(zs), [0, 2000], 'the Z\'s released before the click stay released; nothing recalls them')
  const firstNote = releases.find(({ kind }) => kind === 'note')!

  ok(firstNote.at - clickAt <= releaseGapMs, `first note ${firstNote.at - clickAt} ms after the click`)
  ok(firstNote.at >= 2000 + releaseGapMs)
})

test('a click releases a note at once when the last release was at least 2 s ago', () => {
  deepEqual(times(run((ms) => (ms >= 5300 ? 'note' : null), 9000, [5300])), [5300, 7300])
  deepEqual(kinds(run((ms) => (ms >= 4000 ? 'note' : 'z'), 4000, [4000])), ['z', 'z', 'note'])
})

test('after a Purr session in the dark the Z\'s follow the last note within 2 s; in the light nothing follows', () => {
  const endsAt = 5000
  const dark = run((ms) => (ms < endsAt ? 'note' : 'z'), 12000, [0])
  const lastNote = dark.findLast(({ kind }) => kind === 'note')!
  const firstZ = dark.find(({ kind }) => kind === 'z')!

  equal(firstZ.at - lastNote.at, releaseGapMs)
  const light = run((ms) => (ms < endsAt ? 'note' : null), 12000, [0])

  deepEqual(kinds(light), ['note', 'note', 'note'])
  ok(light.at(-1)!.at < endsAt)
})

test('a Purr session extended by clicks keeps the notes coming every 2 s until it ends, and none after', () => {
  const endsAt = 9500
  const releases = run((ms) => (ms < endsAt ? 'note' : null), 20000, [0, 3100, 6400])

  deepEqual(times(releases), [0, 2000, 4000, 6000, 8000])
  ok(releases.every(({ kind }) => kind === 'note'))
})

test('a theme switch changes only what the next release brings', () => {
  deepEqual(times(run((ms) => (ms < 3000 ? 'z' : null), 10000, [3000])), [0, 2000])
  deepEqual(times(run((ms) => (ms < 3000 ? null : 'z'), 5000, [3000])), [3000, 5000])
  equal(signOf({ pose: 'asleep', isPurring: true }), 'note')
})

test('at most 3 signs rise at once and at most 2 of them are notes; the pool reuses only finished elements', () => {
  for (const releases of randomRuns()) {
    for (let ms = 0; ms <= 60000; ms += 50) {
      const rising = releases.filter((release) => isRising(release, ms))

      ok(rising.length <= 3, `${rising.length} signs at ${ms} ms`)
      ok(rising.filter(({ kind }) => kind === 'note').length <= 2, `notes at ${ms} ms`)
    }

    releases.forEach((release, i) => {
      equal(release.slot, i % signPoolSize)
      const previous = releases[i - signPoolSize]

      if (previous) ok(previous.at + signLooks[previous.kind].riseMs <= release.at, `slot ${release.slot} reused at ${release.at} while rising`)
    })
  }
})

test('one queue decides for both kinds: a note just released holds back a Z, and the other way round', () => {
  let sign: SignKind = 'note'
  const { clock, releases, queue } = queueOn(() => sign)

  const updateAt = (ms: number, next: SignKind) => {
    const before = releases.length

    clock.time = ms
    sign = next
    queue.update()
    return { release: releases[before] ?? null, nextAt: clock.timer!.at }
  }

  equal(updateAt(0, 'note').release?.kind, 'note')
  deepEqual(updateAt(1000, 'z'), { release: null, nextAt: 2000 })
  equal(updateAt(2000, 'z').release?.kind, 'z')
  deepEqual(updateAt(3999, 'note'), { release: null, nextAt: 4000 })
})

test('a stopped queue calls itself no more, and an update schedules exactly one next call', () => {
  const { clock, queue } = queueOn(() => 'z')

  queue.update()
  queue.update()
  equal(clock.timer?.at, 2000)
  queue.stop()
  equal(clock.timer, null)
})

test('the note is only the beamed pair of eighth notes, and the single eighth note is gone from the font', () => {
  equal(signLooks.note.glyph, '♫')
  throws(() => pixelWord('♪'))
  for (const release of run(() => 'note', 20000)) equal(signLooks[release.kind].glyph, '♫')
})

test('each sign is a pixel glyph of the font, 9 rows high', () => {
  for (const { glyph } of Object.values(signLooks)) {
    const { height, path } = pixelWord(glyph)

    equal(height, 9, glyph)
    notEqual(path, '', glyph)
  }

  equal(pixelWord('♫').width, 9)
  equal(pixelWord('Z').width, 7)
})

test('a Z rises straight and steady, without sway, and the CSS gets its whole path', () => {
  const style = signStyle({ kind: 'z', at: 0, slot: 0, column: 1 })

  equal(style['--ease'], 'linear')
  equal(style['--sway'], '0')
  deepEqual(style, {
    '--rise': `${signLooks.z.riseMs}ms`,
    '--climb': String(signLooks.z.climb),
    '--x0': String(signLooks.z.columns[1].from),
    '--x1': String(signLooks.z.columns[1].to),
    '--sway': '0',
    '--ease': 'linear',
  })
})

test('signs in turn rise in alternate columns that never meet, a note\'s sway included', () => {
  const releases = run(() => 'z', 10000)

  deepEqual(releases.map(({ column }) => column), [0, 1, 0, 1, 0, 1])
  const rightEdge = Math.max(...Object.values(signLooks).flatMap(({ glyph, columns: [left], sway }) => [left.from, left.to].map((x) => x + pixelWord(glyph).width + sway)))
  const leftEdge = Math.min(...Object.values(signLooks).flatMap(({ columns: [, right], sway }) => [right.from, right.to].map((x) => x - sway)))

  ok(rightEdge < leftEdge, `left column reaches ${rightEdge}, right column starts at ${leftEdge}`)
})

const css = readFileSync(new URL('../../../app/globals.css', import.meta.url), 'utf8')

test('the keyframes move a sign exactly as the box model of the Z test assumes', () => {
  const sway = css.match(/@keyframes signSway\{(.*?\})\}/)?.[1] ?? ''

  equal(sway, '0%{transform:translateX(calc(-1*var(--px)*var(--sway)))}100%{transform:translateX(calc(var(--px)*var(--sway)))}')
  const rise = css.match(/@keyframes signRise\{(.*?\})\}/)?.[1] ?? ''
  const transforms = [...rise.matchAll(/([\d%,]+)\{[^}]*transform:([^;}]*)/g)].map(([, at, transform]) => [at, transform])

  deepEqual(transforms, [
    ['0%', 'translate(calc(var(--px)*var(--x0)),0)'],
    ['100%', 'translate(calc(var(--px)*var(--x1)),calc(-1*var(--px)*var(--climb)))'],
  ])
  match(rise, /^0%\{opacity:0;/, 'a sign starts invisible')
  match(rise, /100%\{opacity:0;/, 'a sign ends invisible')
})

test('the box of a rising Z never meets the box of another rising Z, the one before it included', () => {
  const zRuns = [
    run(() => 'z', 30000),
    ...randomRuns().map((releases) => releases.filter(({ kind }) => kind === 'z')),
  ]

  for (const zs of zRuns)
    for (let ms = 0; ms <= 60000; ms += 10) {
      const rising = zs.filter((z) => isRising(z, ms))

      for (let i = 0; i < rising.length; i++)
        for (let j = i + 1; j < rising.length; j++)
          ok(!intersect(boxAt(rising[i], ms), boxAt(rising[j], ms)), `Z's released at ${rising[i].at} and ${rising[j].at} meet at ${ms} ms`)
    }
})

test('the cat is out of view when the desk is turned away, zoomed in or flattened by the scroll tilt', () => {
  equal(isCatInView({ yaw: 0.46, zoom: 1, scrollAmount: 0 }), true)
  equal(isCatInView({ yaw: -0.41, zoom: 1, scrollAmount: 0 }), false)
  equal(isCatInView({ yaw: 1.09, zoom: 1, scrollAmount: 0 }), false)
  equal(isCatInView({ yaw: 0.46, zoom: 1.03, scrollAmount: 0 }), false)
  equal(isCatInView({ yaw: 0.46, zoom: 1, scrollAmount: 0.33 }), false)
})
