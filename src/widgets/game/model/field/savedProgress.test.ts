import { deepEqual, equal } from 'node:assert/strict'
import { afterEach, test, vi } from 'vitest'

import { technologies, type Technology } from './tech'

afterEach(() => {
  vi.unstubAllGlobals()
})

const key = 'yh-game'

const fail = () => {
  throw new Error('SecurityError')
}

const stubLocalStorage = (texts: Record<string, string> = {}, { failRead = false, failWrite = false } = {}) => {
  const items = new Map(Object.entries(texts))

  vi.stubGlobal('localStorage', {
    getItem: failRead ? fail : (name: string) => items.get(name) ?? null,
    setItem: failWrite ? fail : (name: string, text: string) => void items.set(name, text),
  })
  return items
}

const newVisitBest = async () => {
  vi.resetModules()
  return (await import('./savedProgress')).readBest
}

const newVisit = async () => {
  vi.resetModules()
  return (await import('./savedProgress')).recordRun
}

const stored = (value: unknown) => ({ [key]: JSON.stringify(value) })
const run = (score: number, collected: readonly Technology[] = []) => ({ score, collected })

const progressFrom = async (texts: Record<string, string>) => {
  stubLocalStorage(texts)
  const { best, stack } = (await newVisit())(run(0))

  return { best, stack }
}

test('the first Run sets the best score to its score and the stack to what it collected', async () => {
  stubLocalStorage()
  deepEqual((await newVisit())(run(42, ['Vite', 'React'])), { score: 42, best: 42, stack: ['React', 'Vite'], collectedThisRun: ['React', 'Vite'] })
})

test('saved progress is read back by the next visit', async () => {
  stubLocalStorage()
  ;(await newVisit())(run(30, ['Docker']))
  deepEqual((await newVisit())(run(0)), { score: 0, best: 30, stack: ['Docker'], collectedThisRun: [] })
})

test('the best score is the highest score of all Runs', async () => {
  stubLocalStorage(stored({ v: 1, best: 50, stack: [] }))
  const recordRun = await newVisit()

  deepEqual([20, 50, 70, 60].map((score) => recordRun(run(score)).best), [50, 50, 70, 70])
})

test('the stack is the union of all Runs, each Technology once, in display order', async () => {
  stubLocalStorage(stored({ v: 1, best: 0, stack: ['GitLab', 'React'] }))
  const result = (await newVisit())(run(5, ['React', 'TypeScript']))

  deepEqual(result.stack, ['TypeScript', 'React', 'GitLab'])
  deepEqual(result.collectedThisRun, ['TypeScript', 'React'])
})

test('the stack never exceeds the 15 Technologies', async () => {
  stubLocalStorage(stored({ v: 1, best: 0, stack: [...technologies, ...technologies] }))
  deepEqual((await newVisit())(run(1, technologies)).stack, technologies)
})

test('a stored best score that is not a whole number of zero or more reads as no best score', async () => {
  for (const best of ['12', -1, 1.5, null, true, [3], { n: 3 }, 1e300, Number.MAX_SAFE_INTEGER + 2])
    equal((await progressFrom(stored({ v: 1, best, stack: ['Vite'] }))).best, 0, JSON.stringify(best))
  for (const raw of ['{"v":1,"best":NaN,"stack":[]}', '{"v":1,"best":"Infinity","stack":[]}']) equal((await progressFrom({ [key]: raw })).best, 0, raw)
})

test('a bad best score keeps a readable stack, and a bad stack keeps a readable best score', async () => {
  deepEqual(await progressFrom(stored({ v: 1, best: -3, stack: ['Vite'] })), { best: 0, stack: ['Vite'] })
  deepEqual(await progressFrom(stored({ v: 1, best: 9, stack: 'Vite' })), { best: 9, stack: [] })
})

test('unknown names and repeats are dropped from a stored stack, known names are kept', async () => {
  const stack = ['React', 'react', 'Rust', 'React', 7, null, { name: 'Vite' }, '<script>', 'Next.js', ' Vite']

  deepEqual((await progressFrom(stored({ v: 1, best: 0, stack }))).stack, ['React', 'Next.js'])
})

test('broken or foreign stored data reads as a first visit', async () => {
  for (const raw of ['', '{', 'null', '42', '"text"', '[]', '[1,2]', '{}', '{"best":5,"stack":["React"]}', '{"v":2,"best":5,"stack":["React"]}', '{"v":"1","best":5,"stack":[]}'])
    deepEqual(await progressFrom({ [key]: raw }), { best: 0, stack: [] }, raw)
})

test('a record replaces a broken stored value, writes only the version, best score and stack, and leaves other keys alone', async () => {
  const items = stubLocalStorage({ [key]: '{"v":1,"best":"lots","stack":["Rust","Vite"]', 'yh-theme': 'night' })

  ;(await newVisit())(run(8, ['Stripe']))
  deepEqual(Object.fromEntries(items), { [key]: '{"v":1,"best":8,"stack":["Stripe"]}', 'yh-theme': 'night' })
})

test('blocked storage starts as a first visit and keeps progress in memory across Runs', async () => {
  stubLocalStorage({}, { failRead: true, failWrite: true })
  const recordRun = await newVisit()

  deepEqual(recordRun(run(10, ['React'])), { score: 10, best: 10, stack: ['React'], collectedThisRun: ['React'] })
  deepEqual(recordRun(run(4, ['Vite'])), { score: 4, best: 10, stack: ['React', 'Vite'], collectedThisRun: ['Vite'] })
})

test('full storage keeps progress in memory across Runs', async () => {
  const before = stored({ v: 1, best: 20, stack: ['Docker'] })
  const items = stubLocalStorage(before, { failWrite: true })
  const recordRun = await newVisit()

  recordRun(run(25, ['Sentry']))
  deepEqual(recordRun(run(3, ['Firebase'])), { score: 3, best: 25, stack: ['Docker', 'Firebase', 'Sentry'], collectedThisRun: ['Firebase'] })
  deepEqual(Object.fromEntries(items), before)
})

test('two tabs never erase each other: a record merges with what the other tab saved since', async () => {
  const items = stubLocalStorage()
  const first = await newVisit()
  const second = await newVisit()

  first(run(40, ['React']))
  deepEqual(second(run(10, ['Vite'])), { score: 10, best: 40, stack: ['React', 'Vite'], collectedThisRun: ['Vite'] })
  deepEqual(JSON.parse(items.get(key)!), { v: 1, best: 40, stack: ['React', 'Vite'] })
  deepEqual(first(run(5)), { score: 5, best: 40, stack: ['React', 'Vite'], collectedThisRun: [] })
})

test('a record keeps the memory copy when the stored value turned unreadable in between', async () => {
  const items = stubLocalStorage()
  const recordRun = await newVisit()

  recordRun(run(30, ['Docker']))
  items.set(key, '{broken')
  deepEqual(recordRun(run(2, ['Stripe'])), { score: 2, best: 30, stack: ['Docker', 'Stripe'], collectedThisRun: ['Stripe'] })
  deepEqual(JSON.parse(items.get(key)!), { v: 1, best: 30, stack: ['Docker', 'Stripe'] })
})

test('the best to show is the higher of this visit\'s and the stored one, 0 before any Run with a score', async () => {
  const items = stubLocalStorage()

  equal((await newVisitBest())(), 0)
  items.set(key, JSON.stringify({ v: 1, best: 0, stack: ['React'] }))
  equal((await newVisitBest())(), 0)
  items.set(key, JSON.stringify({ v: 1, best: 40, stack: [] }))
  equal((await newVisitBest())(), 40)

  vi.resetModules()
  const { readBest, recordRun } = await import('./savedProgress')

  recordRun(run(70))
  items.set(key, '{broken')
  equal(readBest(), 70)
  items.set(key, JSON.stringify({ v: 1, best: 90, stack: [] }))
  equal(readBest(), 90)
})
