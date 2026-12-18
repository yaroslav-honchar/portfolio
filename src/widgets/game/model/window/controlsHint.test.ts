import { doesNotMatch, doesNotThrow, equal, match, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { fieldPixels } from '../field/draw'
import { controlsHint, isControlsHintShown, placeControlsHint } from './controlsHint'
import { phoneView, placeField, zoomedView, type Viewport, type ZoomedView } from './monitor'

const viewports: Viewport[] = [
  { width: 1350, height: 900, devicePixelRatio: 1 },
  { width: 1350, height: 900, devicePixelRatio: 2 },
  { width: 1920, height: 1080, devicePixelRatio: 1 },
  { width: 1920, height: 1080, devicePixelRatio: 2 },
  { width: 390, height: 844, devicePixelRatio: 3 },
]

test('both versions of the hint draw in the pixel font', () => {
  for (const lines of Object.values(controlsHint)) doesNotThrow(() => placeControlsHint(zoomedView(viewports[0]), lines))
})

const touch = { hasFine: false, hasCoarse: true }
const noInsets = { top: 0, right: 0, bottom: 0, left: 0 }
const phoneViews = [[390, 844, 3], [360, 640, 2], [412, 915, 2.625], [844, 390, 3], [640, 360, 2], [915, 412, 2.625]].map(([width, height, devicePixelRatio]) =>
  phoneView({ width, height, devicePixelRatio, safeArea: noInsets, pointers: touch }),
)

test('the hint sits in the top-left corner of the glass, on whole desk pixels, above the field and clear of it', () => {
  const views: [string, ZoomedView][] = [
    ...viewports.map((viewport): [string, ZoomedView] => [`${viewport.width}×${viewport.height}`, zoomedView(viewport)]),
    ...phoneViews.map((view, i): [string, ZoomedView] => [`Phone ${i}`, view]),
  ]

  for (const [name, view] of views) {
    const field = placeField(view, fieldPixels).offset

    for (const lines of Object.values(controlsHint)) {
      const placed = placeControlsHint(view, lines)

      for (const { text, rect } of placed) {
        for (const value of Object.values(rect)) ok(Math.abs(value / view.scale - Math.round(value / view.scale)) < 1e-9, `${text}: ${value} off the desk grid`)
        ok(rect.left >= 0 && rect.top >= 0 && rect.left + rect.width <= view.glass.width, `${text} leaves the glass`)
        ok(rect.top + rect.height < field.top, `${text} touches the field (score bar) at ${name}`)
      }

      for (let i = 1; i < placed.length; i++) ok(placed[i].rect.top >= placed[i - 1].rect.top + placed[i - 1].rect.height, 'lines overlap')
    }
  }
})

test('the hint shows in the ready state and during a Run, not on the still preview, Your stack or the question', () => {
  equal(isControlsHintShown({ isStill: false, isOver: false, isAsking: false }), true)
  equal(isControlsHintShown({ isStill: true, isOver: false, isAsking: false }), false)
  equal(isControlsHintShown({ isStill: false, isOver: true, isAsking: false }), false)
  equal(isControlsHintShown({ isStill: false, isOver: false, isAsking: true }), false)
})

test('the Phone version names the Touch keys and the higher jump, never a tap or a keyboard key', () => {
  const text = controlsHint.touchKeys.join(' ')

  match(text, /↑ jump/)
  match(text, /hold = higher/)
  match(text, /↓ duck/)
  doesNotMatch(text, /tap|space/i)
})
