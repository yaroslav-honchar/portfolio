import { pixelWord, type PixelGlyphs } from '@/lib/pixel'

import type { CssRect, ZoomedView } from './monitor'

export const controlsHint = {
  keys: ['Space / ↑ jump · hold = higher', '↓ duck'],
  touch: ['Tap top half: jump', 'bottom half: duck'],
  touchKeys: ['↑ jump · hold = higher', '↓ duck'],
} as const satisfies Record<string, readonly string[]>

// Desk pixels.
const hintMargin = 4
const hintLinePitch = 12

export type HintLine = {
  readonly text: string
  readonly glyphs: PixelGlyphs
  readonly rect: CssRect
}

export const placeControlsHint = (view: ZoomedView, lines: readonly string[]): readonly HintLine[] => {
  return lines.map((text, i) => {
    const glyphs = pixelWord(text)
    const rect = {
      left: hintMargin * view.scale,
      top: (hintMargin + i * hintLinePitch) * view.scale,
      width: glyphs.width * view.scale,
      height: glyphs.height * view.scale,
    }

    return { text, glyphs, rect }
  })
}

export const isControlsHintShown = ({ isStill, isOver, isAsking }: { isStill: boolean; isOver: boolean; isAsking: boolean }) => !isStill && !isOver && !isAsking
