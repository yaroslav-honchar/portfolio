import type { PointerEvent } from 'react'

export const capturePointer = ({ currentTarget, pointerId }: PointerEvent<Element>) => {
  try {
    currentTarget.setPointerCapture(pointerId)
  } catch {
    // The pointer is already gone; its pointerup or pointercancel still releases the press.
  }
}
