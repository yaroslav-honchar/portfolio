import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

import type { Theme } from '@/lib/theme'

import { useReducedMotion } from '@/hooks/useReducedMotion'
import { createSwitchSound, type ShortSound } from '@/lib/audio'

import { bulbFrame, bulbReach, bulbTones, snapAngle, type BulbTone } from '../model/bulbArt'
import { BulbMotion } from '../model/BulbMotion'

export const useBulbMotion = (theme: Theme, onSwitchClick: () => void) => {
  const isReduced = useReducedMotion()

  const pathRefs = useRef<Partial<Record<BulbTone, SVGPathElement | null>>>({})
  const motionRef = useRef<BulbMotion | null>(null)
  const switchSoundRef = useRef<ShortSound | null>(null)
  const lastThemeRef = useRef(theme)

  useEffect(() => {
    let drawnAngle = 0

    const paint = (angle: number) => {
      const snapped = snapAngle(angle)

      if (snapped === drawnAngle) return
      drawnAngle = snapped
      const { paths } = bulbFrame(snapped)

      for (const tone of bulbTones) pathRefs.current[tone]?.setAttribute('d', paths[tone])
    }

    const created = new BulbMotion(paint)

    motionRef.current = created
    const onBlur = () => created.release()

    addEventListener('blur', onBlur)

    return () => {
      removeEventListener('blur', onBlur)
      created.dispose()
      motionRef.current = null
    }
  }, [])

  useEffect(() => {
    const sound = createSwitchSound()

    switchSoundRef.current = sound

    return () => {
      sound.dispose()
      switchSoundRef.current = null
    }
  }, [])

  useEffect(() => motionRef.current?.setReducedMotion(isReduced), [isReduced])

  useEffect(() => {
    if (theme === lastThemeRef.current) return
    lastThemeRef.current = theme
    motionRef.current?.push(theme === 'dark' ? 1 : -1)
  }, [theme])

  const pathRef = (tone: BulbTone) => (path: SVGPathElement | null) => {
    pathRefs.current[tone] = path
  }

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    const motion = motionRef.current

    if (e.button !== 0 || !motion) return
    motion.press(e.pointerId, e.clientX, e.clientY)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) =>
    motionRef.current?.move(e.pointerId, e.clientX, e.clientY, e.timeStamp, e.pointerType === 'touch', bulbReach)

  const onPointerEnd = (e: PointerEvent<HTMLButtonElement>) => motionRef.current?.release(e.pointerId)

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const motion = motionRef.current

    if (motion && !motion.isSwitchClick(e.detail)) return
    // Inside the press: iOS starts audio only from a gesture.
    switchSoundRef.current?.play()
    onSwitchClick()
  }

  return { pathRef, onClick, onPointerDown, onPointerMove, onPointerEnd }
}
