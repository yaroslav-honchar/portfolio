import { equal } from 'node:assert/strict'
import { test } from 'vitest'

import { nextCase } from './nextCase'

const cases = [{ slug: 'first' }, { slug: 'second' }, { slug: 'third' }]

test('the next Case is the one after the current Case', () => {
  equal(nextCase(cases, 'first').slug, 'second')
  equal(nextCase(cases, 'second').slug, 'third')
})

test('after the last Case comes the first', () => {
  equal(nextCase(cases, 'third').slug, 'first')
})
