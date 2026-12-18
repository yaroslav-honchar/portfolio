import { readStored, writeStored } from '@/lib/storage'

import { technologies, type Technology } from './tech'

export type Progress = {
  readonly best: number
  readonly stack: readonly Technology[]
}

export type RunResult = {
  readonly score: number
  readonly collectedThisRun: readonly Technology[]
} & Progress

const progressKey = 'yh-game'

const progressVersion = 1

const noProgress: Progress = { best: 0, stack: [] }

// Kept in memory too: storage may be blocked or full.
let progress = noProgress

// Both read storage again each time: another tab may have saved since.
export const readBest = () => Math.max(progress.best, readStored('local', progressKey, parseProgress, noProgress).best)

export const recordRun = (run: { readonly score: number; readonly collected: readonly Technology[] }): RunResult => {
  const stored = readStored('local', progressKey, parseProgress, noProgress)

  progress = {
    best: Math.max(progress.best, stored.best, run.score),
    stack: knownTechnologies([...progress.stack, ...stored.stack, ...run.collected]),
  }
  writeStored('local', progressKey, JSON.stringify({ v: progressVersion, ...progress }))

  return { ...progress, score: run.score, collectedThisRun: knownTechnologies(run.collected) }
}

const parseProgress = (text: string): Progress | undefined => {
  const value: unknown = JSON.parse(text)

  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined

  const { v, best, stack } = value as Record<string, unknown>

  if (v !== progressVersion) return undefined
  return { best: wholeNumber(best), stack: Array.isArray(stack) ? knownTechnologies(stack) : [] }
}

const wholeNumber = (value: unknown): number => {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}

const knownTechnologies = (values: readonly unknown[]): readonly Technology[] => {
  return technologies.filter((technology) => values.includes(technology))
}
