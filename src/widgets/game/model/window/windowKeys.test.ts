import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { windowKeyAction, type WindowKey, type WindowKeyAction } from './windowKeys'

const landed: Omit<WindowKey, 'key'> = { hasModifier: false, isLanded: true, isOnButton: false, isOnLink: false, isStill: false, isAsking: false }

const cases: [string, string, Partial<WindowKey>, WindowKeyAction][] = [
  ['Escape closes', 'Escape', {}, 'close'],
  ['Escape closes during a flight', 'Escape', { isLanded: false }, 'close'],
  ['Escape closes from a button', 'Escape', { isOnButton: true }, 'close'],
  ['Escape closes under the question', 'Escape', { isAsking: true }, 'close'],
  ['Escape closes with a modifier', 'Escape', { hasModifier: true }, 'close'],
  ['a shortcut is never the game\'s', ' ', { hasModifier: true }, 'pass'],
  ['a shortcut passes during a flight', 'ArrowUp', { hasModifier: true, isLanded: false }, 'pass'],
  ['Space is prevented during a flight', ' ', { isLanded: false }, 'prevent'],
  ['↑ is prevented during a flight', 'ArrowUp', { isLanded: false }, 'prevent'],
  ['↓ is prevented during a flight', 'ArrowDown', { isLanded: false }, 'prevent'],
  ['Space is prevented during a flight even on a button', ' ', { isLanded: false, isOnButton: true }, 'prevent'],
  ['another key passes during a flight', 'Tab', { isLanded: false }, 'pass'],
  ['Space on a button is the button\'s', ' ', { isOnButton: true }, 'pass'],
  ['Enter on a button is the button\'s', 'Enter', { isOnButton: true }, 'pass'],
  ['↑ on a button starts nothing and does not scroll', 'ArrowUp', { isOnButton: true }, 'prevent'],
  ['↓ on a button starts nothing and does not scroll', 'ArrowDown', { isOnButton: true }, 'prevent'],
  ['Space on the link does not scroll', ' ', { isOnLink: true }, 'prevent'],
  ['↑ on the link is prevented', 'ArrowUp', { isOnLink: true }, 'prevent'],
  ['Enter on the link is the link\'s', 'Enter', { isOnLink: true }, 'pass'],
  ['Tab on a button passes', 'Tab', { isOnButton: true }, 'pass'],
  ['Space on the still preview does nothing', ' ', { isStill: true }, 'prevent'],
  ['↓ on the still preview does nothing', 'ArrowDown', { isStill: true }, 'prevent'],
  ['another key on the still preview passes', 'Tab', { isStill: true }, 'pass'],
  ['Space under the question does nothing', ' ', { isAsking: true }, 'prevent'],
  ['↑ under the question does nothing', 'ArrowUp', { isAsking: true }, 'prevent'],
  ['another key under the question passes', 'Tab', { isAsking: true }, 'pass'],
  ['a button under the question keeps Space', ' ', { isAsking: true, isOnButton: true }, 'pass'],
  ['Space on the field is the game\'s', ' ', {}, 'game'],
  ['↑ on the field is the game\'s', 'ArrowUp', {}, 'game'],
  ['↓ on the field is the game\'s', 'ArrowDown', {}, 'game'],
  ['← on the field goes to the game, which keeps it from scrolling', 'ArrowLeft', {}, 'game'],
  ['any other key on the field goes to the game, which leaves it', 'a', {}, 'game'],
]

test('what each key does in the game window', () => {
  for (const [name, key, change, action] of cases) equal(windowKeyAction({ ...landed, ...change, key }), action, name)
})
