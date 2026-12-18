import { deepEqual, equal, notEqual, ok } from 'node:assert/strict'
import { test, vi } from 'vitest'

import { createPurrSession, purrTiming } from '@/lib/audio/purr'
import { setSoundOn } from '@/lib/sound'

import { buildDesk, DeskRole, palette } from './desk'
import { blinkMs, canClockPause, catPose, createCatPetting, isZzzShown, type CatPose } from './deskCat'

vi.stubGlobal('localStorage', undefined)
setSoundOn(false)

const blinkStarts = (ms: number, isReducedMotion = false) => {
  const starts: number[] = []
  let wasBlinking = false

  for (let time = 0; time <= ms; time += blinkMs) {
    const isBlinking = catPose('light', time, isReducedMotion) === 'blink'

    if (isBlinking && !wasBlinking) starts.push(time)
    wasBlinking = isBlinking
  }

  return starts
}

test('the light theme wakes the cat and the dark theme puts it to sleep, at any time', () => {
  for (let time = 0; time < 60_000; time += 55) {
    notEqual(catPose('light', time, false), 'asleep')
    equal(catPose('dark', time, false), 'asleep')
    equal(catPose('dark', time, true), 'asleep')
  }
})

test('the zzz shows exactly while the cat sleeps', () => {
  equal(isZzzShown(catPose('dark', 0, false)), true)
  for (let time = 0; time < 60_000; time += blinkMs) equal(isZzzShown(catPose('light', time, false)), false)
})

test('the awake cat blinks at irregular moments 3 to 7 seconds apart, one tick each', () => {
  const starts = blinkStarts(120_000)

  ok(starts.length >= 17, `only ${starts.length} blinks in two minutes`)
  const gaps = starts.slice(1).map((start, i) => start - starts[i])

  for (const gap of gaps) ok(gap >= 3000 && gap <= 7000, `gap ${gap} ms`)
  ok(new Set(gaps).size >= 4, 'blinks are regular')
  for (const start of starts) equal(catPose('light', start + blinkMs, false), 'awake', 'a blink lasts one tick')
})

test('with reduced motion the awake cat never blinks', () => {
  deepEqual(blinkStarts(120_000, true), [])
  equal(catPose('light', 0, true), 'awake')
})

test('the desk draws open eyes only for the awake cat', () => {
  const eyes = (pose: CatPose) => buildDesk(pose).filter((box) => box.role === DeskRole.Cat && box.c === palette.white)

  equal(eyes('awake').length, 2, 'each open eye has a glint')
  equal(eyes('blink').length, 0)
  equal(eyes('asleep').length, 0)
  equal(eyes('smile').length, 0, 'a smile squints')
})

test('the desk clock never pauses on a blink: one more tick opens the eyes', () => {
  let blinks = 0

  for (let time = 0; time < 120_000; time += blinkMs) {
    if (canClockPause(time)) continue
    blinks++
    equal(catPose('light', time, false), 'blink', 'the clock keeps ticking only through a blink')
    equal(canClockPause(time + blinkMs), true)
    equal(catPose('light', time + blinkMs, false), 'awake')
  }

  ok(blinks >= 17, `only ${blinks} blinks in two minutes`)
})

const pettedCat = () => {
  let now = 0
  const session = createPurrSession({
    createOutput: () => {
      throw new Error('sound is off: no output')
    },
    now: () => now,
  })
  const petting = createCatPetting()

  return {
    petting,
    at(ms: number) {
      now = ms
    },
    click(ms: number) {
      now = ms
      session.click()
      petting.pet()
    },
    pose: (theme: 'light' | 'dark', isReducedMotion = false) => catPose(theme, 0, isReducedMotion, petting.isPetted(now < session.endsAt())),
  }
}

test('a click makes the cat smile for the whole Purr session in either theme, then the theme decides again', () => {
  for (const isReducedMotion of [false, true]) {
    for (const theme of ['light', 'dark'] as const) {
      const cat = pettedCat()

      cat.click(1000)

      for (let ms = 1000; ms < 1000 + purrTiming.clickMs; ms += 50) {
        cat.at(ms)
        equal(cat.pose(theme, isReducedMotion), 'smile', `${theme} at ${ms} ms`)
      }

      cat.at(1000 + purrTiming.clickMs)
      equal(cat.pose(theme, isReducedMotion), theme === 'dark' ? 'asleep' : 'awake')
    }
  }
})

test('in the dark theme a petted cat is awake without the zzz until the session ends, then sleeps with it', () => {
  const cat = pettedCat()

  cat.click(0)
  cat.at(purrTiming.clickMs - 1)
  equal(isZzzShown(cat.pose('dark')), false)
  cat.at(purrTiming.clickMs)
  equal(isZzzShown(cat.pose('dark')), true)
})

test('clicks during a session keep the cat smiling until the session ends after the last one, without flicker', () => {
  const cat = pettedCat()
  const clicks = [0, 700, 1400, 2100, 2800]
  const poses: CatPose[] = []

  for (let now = 0; now < 8000; now += 25) {
    if (clicks.includes(now)) cat.click(now)
    else cat.at(now)
    poses.push(cat.pose('dark'))
  }

  const end = (2800 + purrTiming.clickMs) / 25

  ok(poses.slice(0, end).every((pose) => pose === 'smile'), 'not smiling during the session')
  ok(poses.slice(end).every((pose) => pose === 'asleep'), 'awake after the session')
})

test('a theme switch ends the smile at once while the session runs on; a new click smiles again', () => {
  for (const isReducedMotion of [false, true]) {
    const cat = pettedCat()

    cat.click(0)
    cat.petting.themeChanged()
    cat.at(300)
    equal(cat.pose('light', isReducedMotion), 'awake')
    cat.petting.themeChanged()
    equal(cat.pose('dark', isReducedMotion), 'asleep', 'a switch back does not revive the smile')
    cat.click(600)
    equal(cat.pose('dark', isReducedMotion), 'smile')
  }
})

test('with reduced motion a petted cat smiles but never blinks afterwards', () => {
  for (let time = 0; time < 60_000; time += blinkMs) notEqual(catPose('light', time, true, false), 'blink')
  equal(catPose('light', 0, true, true), 'smile')
})

test('an unpetted cat keeps the stage 8 rule', () => {
  for (let time = 0; time < 30_000; time += blinkMs) {
    equal(catPose('light', time, false, false), catPose('light', time, false))
    equal(catPose('dark', time, false, false), 'asleep')
  }
})
