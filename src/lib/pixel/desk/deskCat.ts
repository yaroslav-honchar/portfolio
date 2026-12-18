import type { Theme } from '@/lib/theme'

export type CatPose = 'awake' | 'blink' | 'asleep' | 'smile'

// The desk's clock must not tick slower than this, or it misses blinks.
export const blinkMs = 165

const blinkGapsMs = [3400, 5900, 4200, 6700, 3300, 5300, 4600, 6200] as const
const blinkLoopMs = blinkGapsMs.reduce((sum, gap) => sum + gap, 0)

export const catPose = (theme: Theme, time: number, isReducedMotion: boolean, isPetted = false): CatPose => {
  if (isPetted) return 'smile'
  if (theme === 'dark') return 'asleep'
  return !isReducedMotion && isBlinkingAt(time) ? 'blink' : 'awake'
}

export type CatPetting = {
  pet(): void
  themeChanged(): void
  isPetted(isPurring: boolean): boolean
}

export const createCatPetting = (): CatPetting => {
  let isClicked = false

  return {
    pet() {
      isClicked = true
    },
    themeChanged() {
      isClicked = false
    },
    isPetted: (isPurring) => isClicked && isPurring,
  }
}

export const isZzzShown = (pose: CatPose) => pose === 'asleep'

// A clock stopped on a blink leaves the eyes shut for the whole pause.
export const canClockPause = (time: number) => !isBlinkingAt(time)

const isBlinkingAt = (time: number) => {
  let left = ((time % blinkLoopMs) + blinkLoopMs) % blinkLoopMs

  for (const gap of blinkGapsMs) {
    if (left < gap) return left >= gap - blinkMs
    left -= gap
  }

  return false
}
