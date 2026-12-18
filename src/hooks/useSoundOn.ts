'use client'

import { useSyncExternalStore } from 'react'

import { defaultSoundOn, isSoundOn, setSoundOn, subscribeToSound } from '@/lib/sound'

const getServerSnapshot = () => defaultSoundOn

export const useSoundOn = () => {
  const isOn = useSyncExternalStore(subscribeToSound, isSoundOn, getServerSnapshot)

  return [isOn, setSoundOn] as const
}
