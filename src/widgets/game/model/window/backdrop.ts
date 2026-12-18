import type { Phase } from '../field/Game'
import type { CssRect } from './monitor'

export type BackdropClick = 'close' | 'ask' | 'nothing'

export const backdropClick = ({ phase, isStill, isAsking }: { phase: Phase | null; isStill: boolean; isAsking: boolean }): BackdropClick => {
  if (isAsking) return 'nothing'
  return !isStill && (phase === 'running' || phase === 'paused') ? 'ask' : 'close'
}

export type PaintedDesk = {
  readonly pixels: ArrayLike<number>
  readonly width: number
  readonly height: number
  readonly rect: CssRect
}

export const isBackdropAt = ({ pixels, width, height, rect }: PaintedDesk, x: number, y: number): boolean => {
  const column = Math.floor(((x - rect.left) / rect.width) * width)
  const row = Math.floor(((y - rect.top) / rect.height) * height)

  if (column < 0 || row < 0 || column >= width || row >= height) return true
  return pixels[(row * width + column) * 4 + 3] === 0
}
