import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import type { Phase } from '../field/Game'

import { backdropClick, isBackdropAt } from './backdrop'
import { paintZoomedDesk, zoomedView } from './monitor'

test('a backdrop click closes when no Run is going and asks first during a running or paused Run', () => {
  const cases: [Phase | null, 'close' | 'ask'][] = [
    [null, 'close'],
    ['ready', 'close'],
    ['over', 'close'],
    ['running', 'ask'],
    ['paused', 'ask'],
  ]

  for (const [phase, expected] of cases) equal(backdropClick({ phase, isStill: false, isAsking: false }), expected, String(phase))
})

test('on the still preview a backdrop click closes, even over a paused Run', () => {
  equal(backdropClick({ phase: 'paused', isStill: true, isAsking: false }), 'close')
  equal(backdropClick({ phase: 'ready', isStill: true, isAsking: false }), 'close')
})

test('while the question is shown a backdrop click does nothing', () => {
  for (const phase of ['ready', 'running', 'paused', 'over'] as const) equal(backdropClick({ phase, isStill: false, isAsking: true }), 'nothing')
})

test('the dim is where the zoomed desk is transparent or absent; the computer is never the dim', () => {
  for (const viewport of [{ width: 1350, height: 900, devicePixelRatio: 1 }, { width: 390, height: 844, devicePixelRatio: 3 }]) {
    const view = zoomedView(viewport)
    const { width, height } = view.canvas
    const painted = { pixels: paintZoomedDesk(view.camera, width, height, 'awake'), width, height, rect: { left: 0, top: 0, width: width * view.scale, height: height * view.scale } }
    const centre = (rect: { left: number; top: number; width: number; height: number }) => [rect.left + rect.width / 2, rect.top + rect.height / 2] as const

    equal(isBackdropAt(painted, ...centre(view.glass)), false, 'the glass')
    equal(isBackdropAt(painted, ...centre(view.chin)), false, 'the chin')
    const middle = view.glass.top + view.glass.height / 2
    const right = view.glass.left + view.glass.width

    for (const x of [(view.monitor.left + view.glass.left) / 2, (right + view.monitor.left + view.monitor.width) / 2])
      equal(isBackdropAt(painted, x, middle), false, `the case at ${x},${middle}`)
    equal(isBackdropAt(painted, -5, 10), true, 'outside the canvas')
  }

  const view = zoomedView({ width: 1350, height: 900, devicePixelRatio: 1 })
  const { width, height } = view.canvas
  const painted = { pixels: paintZoomedDesk(view.camera, width, height, 'awake'), width, height, rect: { left: 0, top: 0, width: width * view.scale, height: height * view.scale } }

  equal(isBackdropAt(painted, 2, 2), true)
})
