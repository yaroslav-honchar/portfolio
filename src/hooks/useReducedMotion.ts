'use client'

import { useSyncExternalStore } from 'react'

const queryReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)')

const subscribe = (listener: () => void) => {
  const query = queryReducedMotion()

  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

export const useReducedMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => queryReducedMotion().matches,
    () => false,
  )
