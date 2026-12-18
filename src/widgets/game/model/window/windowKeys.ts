import { isGameKey } from './input'

// `prevent`: the key does nothing but must not scroll; `pass`: it is left to the browser.
export type WindowKeyAction = 'close' | 'prevent' | 'game' | 'pass'

export type WindowKey = {
  readonly key: string
  readonly hasModifier: boolean
  readonly isLanded: boolean
  readonly isOnButton: boolean
  readonly isOnLink: boolean
  readonly isStill: boolean
  readonly isAsking: boolean
}

export const windowKeyAction = ({ key, hasModifier, isLanded, isOnButton, isOnLink, isStill, isAsking }: WindowKey): WindowKeyAction => {
  if (key === 'Escape') return 'close'
  if (hasModifier) return 'pass'
  const idle = isGameKey(key) ? 'prevent' : 'pass'

  if (!isLanded) return idle
  if (isOnButton || isOnLink) return isOnButton && key === ' ' ? 'pass' : idle
  if (isStill || isAsking) return idle
  return 'game'
}
