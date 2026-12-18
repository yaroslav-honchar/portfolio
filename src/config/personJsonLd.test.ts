import { deepEqual, doesNotMatch, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { profile, skillGroups } from '@/content'

import { personJsonLd, serializeJsonLd } from './personJsonLd'

const siteUrl = 'https://www.example.com'

test('every field follows the content, and the site address comes from the given url', () => {
  const other = { name: 'Ada Lovelace', title: 'Programmer', location: 'London, United Kingdom', github: 'https://github.com/ada', linkedin: 'https://linkedin.com/in/ada' }
  const person = personJsonLd(other, [{ name: 'Maths', skills: ['Algorithms'] }], 'http://localhost:3000')

  deepEqual(person, {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Ada Lovelace',
    jobTitle: 'Programmer',
    url: 'http://localhost:3000/',
    sameAs: ['https://github.com/ada', 'https://linkedin.com/in/ada'],
    address: { '@type': 'PostalAddress', addressLocality: 'London', addressCountry: 'United Kingdom' },
    knowsAbout: ['Algorithms'],
  })
})

test('a location of one part is the locality and the country is omitted', () => {
  const person = personJsonLd({ ...profile, location: 'Remote' }, skillGroups, siteUrl)

  deepEqual(person.address, { '@type': 'PostalAddress', addressLocality: 'Remote' })
})

test('knowsAbout lists every skill of every group in order, each once', () => {
  const groups = [
    { name: 'A', skills: ['TypeScript', 'React.js'] },
    { name: 'B', skills: ['Node.js', 'TypeScript', 'Docker'] },
  ]

  deepEqual(personJsonLd(profile, groups, siteUrl).knowsAbout, ['TypeScript', 'React.js', 'Node.js', 'Docker'])
  deepEqual(personJsonLd(profile, skillGroups, siteUrl).knowsAbout, [...new Set(skillGroups.flatMap(({ skills }) => skills))])
})

test('the block publishes no email, phone or CV link, even when given the whole Profile', () => {
  const text = serializeJsonLd(personJsonLd(profile, skillGroups, siteUrl))

  ok(!text.includes(profile.email))
  ok(!text.includes(profile.cv))
  doesNotMatch(text, /email|telephone|"phone/i)
})

test('serialized JSON cannot close the script tag: every < becomes \\u003c and the JSON still parses back', () => {
  const data = { name: '</script><script>alert(1)</script>' }
  const text = serializeJsonLd(data)

  ok(!text.includes('<'))
  ok(text.includes('\\u003c/script>'))
  deepEqual(JSON.parse(text), data)
})
