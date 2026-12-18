import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { profile, timeline } from '@/content'

import { pageMeta } from './pageMeta'

test('the title reads the Profile name and title; the description is the Profile description', () => {
  const meta = pageMeta(profile)

  equal(meta.title, `${profile.name} — ${profile.title}`)
  equal(meta.description, profile.description)
  ok(meta.description.length <= 160, `description is ${meta.description.length} characters`)
})

test('every field follows a changed Profile, so none holds a value written by hand', () => {
  const other = { name: 'Ada Lovelace', title: 'Analytical Engine Programmer', description: 'Wrote the first published algorithm.' }
  const meta = pageMeta(other)

  equal(meta.title, 'Ada Lovelace — Analytical Engine Programmer')
  equal(meta.openGraph.title, meta.title)
  equal(meta.twitter.title, meta.title)
  for (const text of [meta.description, meta.openGraph.description, meta.twitter.description]) equal(text, other.description)
})

test('Open Graph and Twitter repeat the title and description; the canonical and og:url are the root path', () => {
  const meta = pageMeta(profile)

  deepEqual(meta.openGraph, { type: 'website', url: '/', title: meta.title, description: meta.description })
  deepEqual(meta.alternates, { canonical: '/' })
  deepEqual(meta.twitter, { card: 'summary_large_image', title: meta.title, description: meta.description })
  deepEqual(Object.keys(meta).sort(), ['alternates', 'description', 'openGraph', 'title', 'twitter'])
})

test('no other job title or Profile fact appears in the title or description', () => {
  const meta = pageMeta(profile)
  const roleTitles = timeline.flatMap((entry) => (entry.kind === 'employment' ? entry.roles.map((role) => role.title) : []))

  ok(roleTitles.length > 0)

  for (const text of [meta.title, meta.description]) {
    for (const role of roleTitles) ok(!text.includes(role), `"${text}" names the Role "${role}"`)
    for (const fact of [profile.email, profile.github, profile.linkedin, profile.cv, profile.about]) ok(!text.includes(fact))
  }
})
