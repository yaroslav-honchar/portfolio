import type { DeskCode, DeskSteam, Face } from '@/lib/pixel/desk'

export type CoffeeRushFrame = {
  steam: DeskSteam
  code: DeskCode | null
  face: Face | null
  key: number
}

// When each key strikes in `/sounds/typing.m4a`, in ms from its start; the recording ends at `typingEndMs`.
const keystrokeMs = [6, 85, 391, 457, 531, 614, 680, 774, 1127, 1415, 1498, 1567, 1668, 1764, 1861]
const typingEndMs = 1923

// The desk's key indexes, one per keystroke: row × 16 + column; 51 is the space bar.
const typedKeys = [18, 21, 36, 51, 19, 34, 24, 51, 39, 22, 17, 51, 20, 35, 51]

const keyPressMs = 70
const cursorBlinkMs = 220
const doneMs = 550
const steamStepMs = 110

// The monitor's part; the steam's tail runs on after it.
export const coffeeRushMs = typingEndMs + doneMs

// One wisp per steam column of the desk; a puff is born every `steamRise` steps after the wisp's delay.
const steamDelays = [0, 3, 6]
const steamRise = 9

// Only puffs born during the monitor's part are drawn, so the last ones rise out and the steam ends empty.
const steamAt = (step: number): DeskSteam =>
  steamDelays.map((delay) => {
    if (step < delay) return null
    const rise = (step - delay) % steamRise

    return (step - rise) * steamStepMs < coffeeRushMs ? rise : null
  })

export const coffeeRushAt = (ms: number): CoffeeRushFrame | null => {
  if (ms < 0) return null
  const steam = steamAt(Math.floor(ms / steamStepMs))

  if (ms >= coffeeRushMs) return steam.some((rise) => rise !== null) ? { steam, code: null, face: null, key: -1 } : null
  if (ms >= typingEndMs) return { steam, code: null, face: 'check', key: -1 }
  const typed = keystrokeMs.filter((at) => at <= ms).length
  const isPressed = typed > 0 && ms - keystrokeMs[typed - 1] < keyPressMs

  return {
    steam,
    code: { line: typed, isCursorOn: Math.floor(ms / cursorBlinkMs) % 2 === 0 },
    face: null,
    key: isPressed ? typedKeys[typed - 1] : -1,
  }
}

// The rush ends at the first steam step past the monitor's part with no puff left.
const lastSteamStep = () => {
  let step = Math.ceil(coffeeRushMs / steamStepMs)

  while (steamAt(step).some((rise) => rise !== null)) step++
  return step
}

const steamSteps = Array.from({ length: lastSteamStep() + 1 }, (_, step) => step * steamStepMs)
const moments = [...steamSteps, ...keystrokeMs, ...keystrokeMs.map((at) => at + keyPressMs), typingEndMs, coffeeRushMs]

// Every moment the drawing changes, in order; at the last one `coffeeRushAt` returns null.
export const coffeeRushChanges: readonly number[] = [...new Set(moments)].sort((a, b) => a - b)
