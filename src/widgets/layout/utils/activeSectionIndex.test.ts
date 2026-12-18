import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { ACTIVE_SECTION_LINE, activeSectionIndex } from './activeSectionIndex'

const windowHeight = 1000
const line = windowHeight * ACTIVE_SECTION_LINE

test('the current section is the last one whose top is above the line in the upper part of the window', () => {
  equal(activeSectionIndex([-800, -100, line - 1, line + 1], windowHeight, false), 2)
})

test('a section whose top sits exactly on the line is not current yet', () => {
  equal(activeSectionIndex([-100, line], windowHeight, false), 0)
})

test('no link is current before the first section reaches the line', () => {
  equal(activeSectionIndex([line + 50, line + 900], windowHeight, false), -1)
})

test('a section missing from the page is skipped', () => {
  equal(activeSectionIndex([-500, -200, null], windowHeight, false), 1)
  equal(activeSectionIndex([null, null], windowHeight, false), -1)
})

test('at the page end the last link is current, even when its section is still below the line', () => {
  equal(activeSectionIndex([-900, -300, line + 200], windowHeight, true), 2)
})
