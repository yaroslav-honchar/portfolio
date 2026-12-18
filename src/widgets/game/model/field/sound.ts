import type { GameState } from './Game'

export type SoundName = 'jump' | 'pickUp' | 'crash'

// Hz, seconds, and a peak gain from 0 to 1.
export type Note = {
  readonly wave: 'square' | 'triangle'
  readonly from: number
  readonly to: number
  readonly start: number
  readonly duration: number
  readonly volume: number
}

export const soundNotes: Readonly<Record<SoundName, readonly Note[]>> = {
  jump: [{ wave: 'square', from: 320, to: 640, start: 0, duration: 0.12, volume: 0.05 }],
  pickUp: [
    { wave: 'square', from: 988, to: 988, start: 0, duration: 0.06, volume: 0.04 },
    { wave: 'square', from: 1319, to: 1319, start: 0.06, duration: 0.14, volume: 0.04 },
  ],
  crash: [{ wave: 'triangle', from: 220, to: 45, start: 0, duration: 0.28, volume: 0.12 }],
}

export const soundsBetween = (previous: GameState, next: GameState): SoundName[] => {
  if (previous.phase !== 'running' || previous.run === next.run) return []
  if (next.phase === 'over') return ['crash']
  if (next.phase !== 'running') return []
  return [
    ...(next.run.cat.pose === 'jump' && previous.run.cat.pose !== 'jump' ? (['jump'] as const) : []),
    ...(next.run.bonus > previous.run.bonus ? (['pickUp'] as const) : []),
  ]
}
