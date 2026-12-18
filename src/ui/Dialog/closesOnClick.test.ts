import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { closesOnClick, isBackdropClick, isOnBackdrop } from './closesOnClick'

const box = { left: 100, right: 400, top: 50, bottom: 300 }

const inside = { x: 200, y: 150, onDialog: true }
const outside = { x: 20, y: 150, onDialog: true }

test('a point on the dialog element outside its box is on the backdrop', () => {
  equal(isOnBackdrop(box, outside), true)
  equal(isOnBackdrop(box, { x: 200, y: 320, onDialog: true }), true)
})

test('a point inside the box, its edge included, is not on the backdrop', () => {
  equal(isOnBackdrop(box, inside), false)
  equal(isOnBackdrop(box, { x: 100, y: 50, onDialog: true }), false)
  equal(isOnBackdrop(box, { x: 400, y: 300, onDialog: true }), false)
})

test('a point that hit a child of the dialog is not on the backdrop, wherever it is', () => {
  equal(isOnBackdrop(box, { ...outside, onDialog: false }), false)
})

test('a press and a release both on the backdrop close the dialog', () => {
  equal(isBackdropClick({ box, point: outside }, { box, point: { x: 30, y: 10, onDialog: true } }), true)
})

test('a press begun inside and released on the backdrop does not close the dialog', () => {
  equal(isBackdropClick({ box, point: inside }, { box, point: outside }), false)
})

test('a press on the backdrop released inside does not close the dialog', () => {
  equal(isBackdropClick({ box, point: outside }, { box, point: inside }), false)
})

test('each point is measured against the box of its moment (the dialog may still be rising)', () => {
  const risen = { left: 100, right: 400, top: 38, bottom: 288 }

  equal(isBackdropClick({ box, point: { x: 200, y: 40, onDialog: true } }, { box: risen, point: { x: 200, y: 40, onDialog: true } }), false)
})

test('by default a click closes only when its press and its release were on the backdrop', () => {
  equal(closesOnClick('backdrop', { box, point: outside }, { box, point: outside }), true)
  equal(closesOnClick('backdrop', { box, point: inside }, { box, point: outside }), false)
  equal(closesOnClick('backdrop', null, { box, point: outside }), false)
})

test('in self mode any click that targets the dialog closes it, a press begun inside included', () => {
  equal(closesOnClick('self', { box, point: { ...inside, onDialog: false } }, { box, point: outside }), true)
  equal(closesOnClick('self', null, { box, point: inside }), true)
})

test('in self mode a click on a child of the dialog does not close it', () => {
  equal(closesOnClick('self', { box, point: outside }, { box, point: { ...outside, onDialog: false } }), false)
})
