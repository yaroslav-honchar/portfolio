import { deepEqual } from 'node:assert/strict'
import { test } from 'vitest'

import { caseList } from '@/content'
import { faces } from '@/lib/pixel/desk'

import { deskReaction } from './deskReaction'

const reference = {
  'payment-flow': 'check',
  'ai-note-taker': 'audio',
  localization: 'globe',
  performance: 'speedometer',
  'react-service': 'atom',
  'shopify-auctions': 'priceTag',
} as const

test('the reference table covers every Case', () => {
  deepEqual(caseList.map((c) => c.slug).sort(), Object.keys(reference).sort())
})

test('a Case in focus shows its face for 1750 ms', () => {
  for (const { slug } of caseList) deepEqual(deskReaction({ kind: 'case-focus', slug }), { face: reference[slug], ms: 1750 })
})

test('a closed Case shows its face for 2500 ms', () => {
  for (const { slug } of caseList) deepEqual(deskReaction({ kind: 'case-close', slug }), { face: reference[slug], ms: 2500 })
})

test('the monitor has no heart face and every Case has its own face', () => {
  deepEqual([...faces], ['smile', 'check', 'audio', 'globe', 'speedometer', 'atom', 'priceTag'])
  deepEqual(caseList.map(({ slug }) => deskReaction({ kind: 'case-focus', slug }).face).sort(), faces.filter((face) => face !== 'smile').sort())
})
