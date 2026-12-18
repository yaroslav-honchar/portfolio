import type { DeskCode, DeskSteam, Face } from '@/lib/pixel/desk'

export type CoffeeRushFrame = {
  steam: DeskSteam
  code: DeskCode | null
  face: Face | null
  key: number
}

const typingSteps = 12

// The monitor's part; the steam's tail runs on after it.
export const coffeeRushSteps = 17

// The desk's key indexes: row × 16 + column; 51 is the space bar.
const typedKeys = [18, 21, 36, 51, 19, 34, 24, 51, 39, 22, 17, 51]

// One wisp per steam column of the desk; a puff is born every `steamRise` steps after the wisp's delay.
const steamDelays = [0, 3, 6]
const steamRise = 9

export const coffeeRushStepMs = (isReduced: boolean) => (isReduced ? 250 : 110)

// Only puffs born during the monitor's part are drawn, so the last ones rise out and the steam ends empty.
const steamAt = (step: number): DeskSteam =>
  steamDelays.map((delay) => {
    if (step < delay) return null
    const rise = (step - delay) % steamRise

    return step - rise < coffeeRushSteps ? rise : null
  })

export const coffeeRushAt = (step: number): CoffeeRushFrame | null => {
  if (step < 0) return null
  const steam = steamAt(step)

  if (step >= coffeeRushSteps) return steam.some((rise) => rise !== null) ? { steam, code: null, face: null, key: -1 } : null
  const isTyping = step < typingSteps

  return {
    steam,
    code: isTyping ? { line: step, isCursorOn: step % 4 < 2 } : null,
    face: isTyping ? null : 'check',
    key: isTyping ? typedKeys[step % typedKeys.length] : -1,
  }
}
