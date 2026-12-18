import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { profile, timeline } from '@/content'

import { pageMeta } from './pageMeta'

test('title and description read the Profile name, title and location', () => {
  const meta = pageMeta(profile)

  equal(meta.title, `${profile.name} — ${profile.title}`)
  for (const value of [profile.name, profile.title, profile.location]) ok(meta.description.includes(value), `description lacks "${value}"`)
  ok(meta.description.length <= 160, `description is ${meta.description.length} characters`)
})

test('every field follows a changed Profile, so none holds a value written by hand', () => {
  const other = { name: 'Ada Lovelace', title: 'Analytical Engine Programmer', location: 'London, UK' }
  const meta = pageMeta(other)
  const texts = [meta.title, meta.description, meta.openGraph.title, meta.openGraph.description, meta.twitter.title, meta.twitter.description]

  for (const text of texts)
    for (const value of [profile.name, profile.title, profile.location]) ok(!text.includes(value), `"${text}" still holds "${value}"`)
  equal(meta.title, 'Ada Lovelace — Analytical Engine Programmer')
  ok(meta.description.includes('London, UK'))
})

test('Open Graph and Twitter repeat the title and description; the canonical and og:url are the root path', () => {
  const meta = pageMeta(profile)

  deepEqual(meta.openGraph, { type: 'website', url: '/', title: meta.title, description: meta.description })
  deepEqual(meta.alternates, { canonical: '/' })
  deepEqual(meta.twitter, { card: 'summary', title: meta.title, description: meta.description })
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
