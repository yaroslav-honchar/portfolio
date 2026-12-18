import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import {
  caseList, featuredCase, featuredCaseList, findCase, formatPeriod, formatYears, education, skillGroups, timeline,
  type Period, type TimelineEmployment,
} from '.'

const employments = timeline.filter((e): e is TimelineEmployment => e.kind === 'employment')
const end = (p: Period) => (p.to === 'present' ? '9999-12' : p.to)

test('every Case belongs to exactly one Role', () => {
  for (const c of caseList) {
    const owners = employments.flatMap((e) => e.roles).filter((r) => r.cases.some((rc) => rc.slug === c.slug))

    equal(owners.length, 1, `${c.slug} is linked from ${owners.length} Roles`)
    equal(findCase(c.slug).case.title, c.title)
  }
})

test('every period starts before it ends', () => {
  const periods = [...timeline.map((e) => e.period), ...employments.flatMap((e) => e.roles.map((r) => r.period)), ...education.map((s) => s.period)]

  for (const p of periods) ok(p.from <= end(p), formatPeriod(p))
})

test('career is newest first and entries do not overlap', () => {
  for (let i = 1; i < timeline.length; i++) {
    const newer = timeline[i - 1].period
    const older = timeline[i].period

    ok(end(older) <= newer.from, `${formatPeriod(older)} overlaps ${formatPeriod(newer)}`)
  }
})

test('roles in an Employment are newest first and inside its period', () => {
  for (const e of employments) {
    ok(e.roles.length > 0, e.company)
    for (let i = 1; i < e.roles.length; i++) ok(e.roles[i].period.from <= e.roles[i - 1].period.from, e.company)
    for (const r of e.roles) ok(r.period.from >= e.period.from && end(r.period) <= end(e.period), `${e.company}: ${r.title}`)
  }
})

test('at most one Role is current', () => {
  const current = employments.flatMap((e) => e.roles).filter((r) => r.current)

  ok(current.length <= 1)
})

test('skill tags are unique', () => {
  const all = skillGroups.flatMap((g) => g.skills)

  equal(new Set(all).size, all.length)
})

test('periods format for display', () => {
  equal(formatPeriod({ from: '2025-07', to: '2026-11' }), 'Jul 2025 – Nov 2026')
  equal(formatPeriod({ from: '2025-07', to: 'present' }), 'Jul 2025 – present')
  equal(formatYears({ from: '2021-08', to: '2022-02' }), '2021–2022')
  equal(formatYears({ from: '2021-01', to: '2021-06' }), '2021')
})

test('the localization metric parses to a positive locale count', () => {
  const count = Number.parseInt(featuredCase('localization').metric, 10)

  ok(Number.isInteger(count) && count > 0)
})

test('Selected work features Payment flow, AI note taker, Localization and Performance, in that order, each with a metric', () => {
  deepEqual(featuredCaseList.map(({ slug }) => slug), ['payment-flow', 'ai-note-taker', 'localization', 'performance'])
  for (const c of featuredCaseList) ok(c.metric, c.slug)
})

test('the other Cases have no metric and are linked from Experience', () => {
  const others = caseList.filter((c) => !featuredCaseList.some(({ slug }) => slug === c.slug))

  deepEqual(others.map(({ slug }) => slug), ['react-service', 'shopify-auctions'])
  for (const c of others) equal(c.metric, undefined, c.slug)
  equal(findCase('react-service').employment.company, 'Galaxy IT')
  equal(findCase('shopify-auctions').employment.company, 'Web Systems Solutions')
})
