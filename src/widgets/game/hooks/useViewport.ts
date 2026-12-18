'use client'

import { useMemo, useSyncExternalStore } from 'react'

import type { GameScreen } from '../model/window/monitor'

// Only CSS knows the safe-area insets: script reads them as this element's padding.
let safeAreaProbe: HTMLElement | null = null

const finePointer = '(any-pointer: fine)'
const coarsePointer = '(any-pointer: coarse)'

const readSafeArea = () => {
  if (!safeAreaProbe) return '0 0 0 0'
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(safeAreaProbe)

  return [paddingTop, paddingRight, paddingBottom, paddingLeft].map((value) => parseFloat(value) || 0).join(' ')
}

// A string, so an unchanged screen re-renders nothing.
const read = () =>
  `${innerWidth} ${innerHeight} ${devicePixelRatio} ${readSafeArea()} ${Number(matchMedia(finePointer).matches)} ${Number(matchMedia(coarsePointer).matches)}`

const subscribe = (listener: () => void) => {
  if (!safeAreaProbe) {
    safeAreaProbe = document.createElement('div')
    safeAreaProbe.setAttribute('aria-hidden', 'true')
    safeAreaProbe.style.cssText =
      'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    document.body.append(safeAreaProbe)
  }

  // The query matches one ratio only, so renew it on each change.
  let resolution: MediaQueryList | null = null

  const watchResolution = () => {
    resolution?.removeEventListener('change', onResolution)
    resolution = matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
    resolution.addEventListener('change', onResolution)
  }

  const onResolution = () => {
    watchResolution()
    listener()
  }

  watchResolution()
  const pointers = [matchMedia(finePointer), matchMedia(coarsePointer)]

  for (const query of pointers) query.addEventListener('change', listener)
  addEventListener('resize', listener)

  return () => {
    resolution?.removeEventListener('change', onResolution)
    for (const query of pointers) query.removeEventListener('change', listener)
    removeEventListener('resize', listener)
  }
}

export const useViewport = (): GameScreen | null => {
  const snapshot = useSyncExternalStore(subscribe, read, () => null)

  return useMemo(() => {
    if (!snapshot) return null
    const [width, height, devicePixelRatio, top, right, bottom, left, hasFine, hasCoarse] = snapshot.split(' ').map(Number)

    return { width, height, devicePixelRatio, safeArea: { top, right, bottom, left }, pointers: { hasFine: hasFine === 1, hasCoarse: hasCoarse === 1 } }
  }, [snapshot])
}
