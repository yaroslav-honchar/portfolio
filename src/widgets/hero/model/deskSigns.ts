import { isZzzShown, type CatPose } from '@/lib/pixel/desk'

export type SignKind = 'note' | 'z'

export const releaseGapMs = 2000

// Distances in glyph pixels (`--px`), up and to the right of the anchor over the cat.
export type SignLook = {
  glyph: string
  riseMs: number
  climb: number
  columns: readonly [{ from: number; to: number }, { from: number; to: number }]
  sway: number
  easing: string
}

// The left column stays at or left of 0 and the right one at or right of 1, sway included,
// and the Z rises linearly without sway: otherwise signs cover each other.
export const signLooks: Record<SignKind, SignLook> = {
  note: {
    glyph: '♫',
    riseMs: 4000,
    climb: 20,
    columns: [{ from: -10, to: -12 }, { from: 2, to: 4 }],
    sway: 1,
    easing: 'cubic-bezier(.46,.03,.52,.96)',
  },
  z: {
    glyph: 'Z',
    riseMs: 6000,
    climb: 20,
    columns: [{ from: -8, to: -11 }, { from: 1, to: 4 }],
    sway: 0,
    easing: 'linear',
  },
}

// The longest rise over the release gap: a reused element has always finished.
export const signPoolSize = 3

export type Release = {
  kind: SignKind
  at: number
  slot: number
  column: 0 | 1
}

export type SignClock = {
  now: () => number
  schedule: (callback: () => void, ms: number) => () => void
}

export type SignQueueDeps = {
  clock: SignClock
  signAt: (now: number) => SignKind | null
  onRelease: (release: Release) => void
}

export class SignQueue {
  #lastAt = -Infinity
  #count = 0
  #cancelNext: (() => void) | null = null

  readonly #deps: SignQueueDeps

  constructor(deps: SignQueueDeps) {
    this.#deps = deps
  }

  update() {
    const { clock, signAt, onRelease } = this.#deps

    this.stop()
    const now = clock.now()
    const { release, nextAt } = this.#next(now, signAt(now))

    if (release) onRelease(release)
    this.#cancelNext = clock.schedule(() => this.update(), nextAt - now)
  }

  stop() {
    this.#cancelNext?.()
    this.#cancelNext = null
  }

  #next(now: number, sign: SignKind | null): { release: Release | null; nextAt: number } {
    const dueAt = this.#lastAt + releaseGapMs

    if (now < dueAt) return { release: null, nextAt: dueAt }
    if (!sign) return { release: null, nextAt: now + releaseGapMs }
    const release: Release = { kind: sign, at: now, slot: this.#count % signPoolSize, column: this.#count % 2 === 0 ? 0 : 1 }

    this.#count++
    this.#lastAt = now
    return { release, nextAt: now + releaseGapMs }
  }
}

export const signOf = ({ pose, isPurring }: { pose: CatPose; isPurring: boolean }): SignKind | null =>
  isPurring ? 'note' : isZzzShown(pose) ? 'z' : null

export const signStyle = ({ kind, column }: Release) => {
  const { riseMs, climb, columns, sway, easing } = signLooks[kind]

  return {
    '--rise': `${riseMs}ms`,
    '--climb': String(climb),
    '--x0': String(columns[column].from),
    '--x1': String(columns[column].to),
    '--sway': String(sway),
    '--ease': easing,
  }
}

export const isCatInView = ({ yaw, zoom, scrollAmount }: { yaw: number; zoom: number; scrollAmount: number }) =>
  yaw >= -0.4 && yaw <= 1.08 && zoom <= 1.02 && scrollAmount <= 0.32
