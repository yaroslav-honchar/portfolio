import { deepEqual, equal } from 'node:assert/strict'
import { test } from 'vitest'

import { caseList } from '@/content'

import { nextCase } from './nextCase'

const cases = [{ slug: 'first' }, { slug: 'second' }, { slug: 'third' }]

test('the next Case is the one after the current Case', () => {
  equal(nextCase(cases, 'first').slug, 'second')
  equal(nextCase(cases, 'second').slug, 'third')
})

test('after the last Case comes the first', () => {
  equal(nextCase(cases, 'third').slug, 'first')
})

test('Next walks all six Cases in content order, featured or not, and comes back to the first', () => {
  const walked = [caseList[0]]

  while (walked.length <= caseList.length) walked.push(nextCase(caseList, walked[walked.length - 1].slug))
  deepEqual(walked, [...caseList, caseList[0]])
  equal(caseList.length, 6)
})
