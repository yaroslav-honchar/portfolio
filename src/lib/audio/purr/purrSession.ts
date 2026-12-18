import { isSoundOn, subscribeToSound } from '@/lib/sound'

export const purrTiming = {
  clickMs: 2500,
  fadeInMs: 250,
  fadeOutMs: 400,
  muteFadeMs: 300,
  continueWithinMs: 1000,
  // The length of public/sounds/purr.mp3.
  recordingMs: 8000,
} as const

export type LevelPoint = {
  readonly atMs: number
  readonly level: number
}

export type PurrOutput = {
  isReady(): boolean
  prepare(): Promise<void>
  play(offsetSeconds: number, levels: readonly LevelPoint[]): void
  shape(levels: readonly LevelPoint[]): void
  close(): void
}

export type PurrSession = {
  click(): void
  endsAt(): number
  dispose(): void
}

type Run = {
  readonly startedAt: number
  readonly offsetMs: number
  endsAt: number
}

export const createPurrSession = ({
  createOutput,
  now,
}: {
  createOutput: () => PurrOutput
  now: () => number
}): PurrSession => {
  let output: PurrOutput | null = null
  let isDisposed = false
  let run: Run | null = null
  let levels: readonly LevelPoint[] = []
  let wantsSound = false

  const positionAt = (current: Run, atMs: number) => current.offsetMs + (atMs - current.startedAt)
  const isSounding = (atMs: number) => levels.length > 0 && atMs < levels[levels.length - 1].atMs

  const unsubscribe = subscribeToSound(() => {
    if (!isSoundOn()) fadeOut()
  })

  const start = (current: Run, atMs: number) => {
    if (!output) return
    levels = envelope(atMs, 0, current.endsAt)

    try {
      output.play(positionAt(current, atMs) / 1000, levels)
    } catch {
      levels = []
    }
  }

  const reshape = (next: readonly LevelPoint[]) => {
    levels = next

    try {
      output?.shape(levels)
    } catch {
      levels = []
    }
  }

  // Ask at every click, never wait for an earlier ask: iOS may leave its resume pending for ever.
  const prepare = (device: PurrOutput) => {
    try {
      device.prepare().then(
        () => {
          const atMs = now()

          if (isDisposed || !run || !wantsSound || isSounding(atMs) || !output?.isReady()) return
          if (run.endsAt - atMs >= purrTiming.fadeInMs + purrTiming.fadeOutMs) start(run, atMs)
        },
        () => {
          // Silent: the next click asks again.
        },
      )
    } catch {
      // Silent: the next click asks again.
    }
  }

  const outputNow = () => {
    try {
      output ??= createOutput()
    } catch {
      // No audio in this browser: the cat still smiles.
    }

    return output
  }

  const fadeOut = () => {
    wantsSound = false
    const atMs = now()

    if (!isSounding(atMs)) return
    const endMs = Math.min(atMs + purrTiming.muteFadeMs, levels[levels.length - 1].atMs)

    reshape([{ atMs, level: levelAt(levels, atMs) }, { atMs: endMs, level: 0 }])
  }

  const nextRun = (last: Run | null, atMs: number): Run => {
    const stoppedAt = last ? positionAt(last, last.endsAt) : 0
    const isRecent = last !== null && atMs - last.endsAt < purrTiming.continueWithinMs
    const hasRoom = stoppedAt <= purrTiming.recordingMs - purrTiming.clickMs

    return { startedAt: atMs, offsetMs: isRecent && hasRoom ? stoppedAt : 0, endsAt: atMs }
  }

  return {
    click() {
      if (isDisposed) return
      const atMs = now()

      if (!run || atMs >= run.endsAt) run = nextRun(run, atMs)
      run.endsAt = Math.min(atMs + purrTiming.clickMs, run.startedAt + purrTiming.recordingMs - run.offsetMs)
      wantsSound = isSoundOn()
      if (!wantsSound) return
      if (isSounding(atMs)) return reshape(envelope(atMs, levelAt(levels, atMs), run.endsAt))
      const device = outputNow()

      if (device?.isReady()) start(run, atMs)
      else if (device) prepare(device)
    },
    endsAt: () => run?.endsAt ?? -Infinity,
    dispose() {
      isDisposed = true
      unsubscribe()

      try {
        output?.close()
      } catch {
        // Already closed.
      }

      output = null
    },
  }
}

export const envelope = (atMs: number, fromLevel: number, endMs: number): LevelPoint[] => {
  const { fadeInMs, fadeOutMs } = purrTiming
  const fullAt = atMs + fadeInMs * (1 - fromLevel)
  const fallAt = endMs - fadeOutMs

  if (fullAt <= fallAt) {
    return [{ atMs, level: fromLevel }, { atMs: fullAt, level: 1 }, { atMs: fallAt, level: 1 }, { atMs: endMs, level: 0 }]
  }

  // Where a rise of 1/fadeInMs meets a fall of 1/fadeOutMs.
  const peakAt = (endMs / fadeOutMs - fromLevel + atMs / fadeInMs) / (1 / fadeInMs + 1 / fadeOutMs)

  if (peakAt <= atMs) return [{ atMs, level: fromLevel }, { atMs: endMs, level: 0 }]
  return [{ atMs, level: fromLevel }, { atMs: peakAt, level: (endMs - peakAt) / fadeOutMs }, { atMs: endMs, level: 0 }]
}

export const levelAt = (levels: readonly LevelPoint[], atMs: number): number => {
  if (levels.length === 0) return 0
  if (atMs <= levels[0].atMs) return levels[0].level

  for (let i = 1; i < levels.length; i++) {
    const [from, to] = [levels[i - 1], levels[i]]

    if (atMs <= to.atMs) return to.atMs === from.atMs ? to.level : from.level + ((to.level - from.level) * (atMs - from.atMs)) / (to.atMs - from.atMs)
  }

  return levels[levels.length - 1].level
}
