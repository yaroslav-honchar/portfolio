import type { Input } from '../field/core'

export type Button = keyof Input

export type TouchKey = Button

export type TouchKeysDown = Readonly<Record<TouchKey, boolean>>

export const keyButtons: Readonly<Record<string, Button>> = { ' ': 'jump', ArrowUp: 'jump', ArrowDown: 'duck' }

export const isGameKey = (key: string) => key in keyButtons

export const shortPressMs = 150
// A pointer's click this soon after a finger left the key is that tap's own.
export const tapClickMs = 1000

export type TouchKeysState = {
  readonly isShown: boolean
  readonly isInert: boolean
  readonly isLive: boolean
}

export const touchKeysState = ({ orientation, isOver, isStill }: {
  orientation: 'portrait' | 'landscape' | null
  isOver: boolean
  isStill: boolean
}): TouchKeysState => {
  const isShown = orientation !== null && !(isOver && orientation === 'portrait')
  const isInert = isStill || isOver

  return { isShown, isInert, isLive: isShown && !isInert }
}
