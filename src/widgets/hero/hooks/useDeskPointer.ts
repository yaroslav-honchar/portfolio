import { useEffect, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'

import type { DeskScene } from '../model/DeskScene'

import { useDeskActions } from './useDeskActions'

export type DeskHoldRing = { left: number; top: number }

const partUnder = (scene: DeskScene, e: PointerEvent<HTMLCanvasElement>) => {
  const canvas = e.currentTarget
  const bounds = canvas.getBoundingClientRect()
  const x = Math.floor(((e.clientX - bounds.left) / bounds.width) * canvas.width)
  const y = Math.floor(((e.clientY - bounds.top) / bounds.height) * canvas.height)

  return scene.partAt(x, y, canvas)
}

const holdRingAt = (e: PointerEvent<HTMLCanvasElement>): DeskHoldRing => {
  const bounds = e.currentTarget.getBoundingClientRect()

  return { left: ((e.clientX - bounds.left) / bounds.width) * 100, top: ((e.clientY - bounds.top) / bounds.height) * 100 }
}

export const useDeskPointer = (scene: DeskScene, canvasRef: RefObject<HTMLCanvasElement | null>) => {
  const actionsFor = useDeskActions()

  const [holdRing, setHoldRing] = useState<DeskHoldRing | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) return

    // React's onTouchMove is passive; only a non-passive listener can stop the page's scroll.
    const keepHeldGesture = (e: TouchEvent) => {
      if (scene.isHeld && e.cancelable) e.preventDefault()
    }

    canvas.addEventListener('touchmove', keepHeldGesture, { passive: false })
    return () => canvas.removeEventListener('touchmove', keepHeldGesture)
  }, [scene, canvasRef])

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.dataset.press = ''
    if (e.button !== 0 || scene.isDragging) return
    const isTouch = e.pointerType === 'touch'

    scene.grab({ id: e.pointerId, x: e.clientX, y: e.clientY, isTouch }, partUnder(scene, e))
    e.currentTarget.setPointerCapture(e.pointerId)
    if (isTouch) setHoldRing(holdRingAt(e))
  }

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget

    if (!scene.isDragging) {
      const part = partUnder(scene, e)

      canvas.style.cursor = part ? 'pointer' : 'grab'
      if (e.pointerType === 'mouse') scene.hover(part)
      return
    }

    if (!scene.dragTo({ id: e.pointerId, x: e.clientX, y: e.clientY })) return
    canvas.style.cursor = 'grabbing'
    setHoldRing(null)
  }

  const finish = (e: PointerEvent<HTMLCanvasElement>) => {
    const released = scene.release(e.pointerId)

    if (!released) return
    e.currentTarget.style.cursor = 'grab'
    setHoldRing(null)
    if (released.isTap && e.type === 'pointerup') scene.activate(released.part, actionsFor(e.currentTarget))
  }

  const onContextMenu = (e: MouseEvent<HTMLCanvasElement>) => {
    if (scene.isHeld) e.preventDefault()
  }

  return { holdRing, onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish, onLostPointerCapture: finish, onContextMenu }
}
