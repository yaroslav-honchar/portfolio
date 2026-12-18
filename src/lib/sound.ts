import { readStored, writeStored } from '@/lib/storage'

const soundKey = 'yh-sound'

export const defaultSoundOn = true

// Read on first use: this module also loads on the server.
let isOn: boolean | undefined
const listeners = new Set<() => void>()

export const isSoundOn = () => (isOn ??= readStored('local', soundKey, (text) => text !== 'off', defaultSoundOn))

export const setSoundOn = (next: boolean) => {
  if (next === isSoundOn()) return

  isOn = next
  writeStored('local', soundKey, next ? 'on' : 'off')
  for (const listener of listeners) listener()
}

export const subscribeToSound = (listener: () => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}
