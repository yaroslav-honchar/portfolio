import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { timeline } from '@/content'

import { employmentAnchor, navSections, sections } from './sections'

test('sections are in page order', () => {
  deepEqual(sections.map((section) => section.id), ['home', 'achievements', 'work', 'experience', 'stack', 'education', 'contact'])
})

test('the nav lists work, experience, stack and contact with their labels, and not home, achievements or education', () => {
  deepEqual(navSections.map(({ id, label }) => ({ id, label })), [
    { id: 'work', label: 'Work' },
    { id: 'experience', label: 'Experience' },
    { id: 'stack', label: 'Stack' },
    { id: 'contact', label: 'Contact' },
  ])
})

test('every Employment gets its own anchor that no section id takes', () => {
  const anchors = timeline.flatMap((entry) => (entry.kind === 'employment' ? [employmentAnchor(entry.id)] : []))
  const sectionIdList: string[] = sections.map((section) => section.id)

  equal(new Set(anchors).size, anchors.length)
  for (const anchor of anchors) ok(!sectionIdList.includes(anchor), `${anchor} clashes with a section id`)
})
