import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { profile, skillGroups } from '@/content'

import { technologies, technologyInCv } from './tech'

const curated = [
  'TypeScript', 'React', 'Next.js', 'Node.js', 'NestJS', 'PostgreSQL', 'Redux', 'Vite',
  'Docker', 'Firebase', 'Socket.io', 'Stripe', 'Claude', 'Sentry', 'GitLab',
]

test('the game holds exactly the 15 curated Technologies of the plan, without repeats', () => {
  equal(new Set(technologies).size, technologies.length)
  deepEqual([...technologies].sort(), [...curated].sort())
  deepEqual(Object.keys(technologyInCv).sort(), [...curated].sort())
})

test('every Technology maps to a skill tag of the CV, TypeScript to the Profile title', () => {
  const tags = new Set(skillGroups.flatMap((group) => group.skills))

  for (const technology of technologies) {
    const mention = technologyInCv[technology]

    if (mention.kind === 'skill') ok(tags.has(mention.tag), `${technology}: no skill tag "${mention.tag}" in skillGroups`)
    else ok(profile.title.includes(technology), `${technology}: not named in the Profile title "${profile.title}"`)
  }

  equal(technologyInCv.TypeScript.kind, 'profile-title')
})
