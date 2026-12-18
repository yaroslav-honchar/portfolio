import { contrastRatio, parseColor } from '@/utils/contrast'

import type { Sprite } from './sprites'
import type { Technology } from './tech'

import { logoIcons } from './logoIcons'

export type LogoSprite = {
  readonly mask: Sprite
  readonly brand: string
}

export type LogoSpriteOf = (technology: Technology) => LogoSprite

export type LogoPalette = {
  readonly background: string
  readonly ink: string
  readonly muted: string
}

export const logoPixels = 16
// Of 255: a quarter covered keeps thin strokes (PostgreSQL, Node.js).
export const logoCoverage = 64
export const logoCell = '#'

export const maskFromPixels = (pixels: ArrayLike<number>, size: number): Sprite => {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => (pixels[(y * size + x) * 4 + 3] >= logoCoverage ? logoCell : '.')).join(''),
  )
}

const iconViewBox = 24

const sprites = new Map<Technology, LogoSprite>()

export const logoSprite: LogoSpriteOf = (technology) => {
  const cached = sprites.get(technology)

  if (cached) return cached
  const { path, hex } = logoIcons[technology]
  const sprite = { mask: maskFromPixels(rasterise(path, logoPixels), logoPixels), brand: `#${hex}` }

  sprites.set(technology, sprite)
  return sprite
}

const rasterise = (path: string, size: number) => {
  const canvas = document.createElement('canvas')

  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })

  if (!context) return new Uint8ClampedArray(size * size * 4)
  context.scale(size / iconViewBox, size / iconViewBox)
  context.fill(new Path2D(path))
  return context.getImageData(0, 0, size, size).data
}

// WCAG 2.2 SC 1.4.11: 3:1 for graphics.
export const minLogoContrast = 3

export const logoColor = (brand: string, palette: LogoPalette): string => {
  const contrast = safeContrast(brand, palette.background)

  return contrast !== null && contrast >= minLogoContrast ? brand : palette.ink
}

const greyInkShare = 0.45

export const logoGrey = (palette: LogoPalette): string => {
  const ink = safeParse(palette.ink)
  const background = safeParse(palette.background)

  if (!ink || !background) return palette.muted
  return `#${ink.map((channel, i) => Math.round(channel * greyInkShare + background[i] * (1 - greyInkShare)).toString(16).padStart(2, '0')).join('')}`
}

// `parseColor` throws on colours that are not hex.
const safeParse = (color: string) => {
  try {
    return parseColor(color.trim())
  } catch {
    return null
  }
}

const safeContrast = (first: string, second: string) => {
  try {
    return contrastRatio(first.trim(), second.trim())
  } catch {
    return null
  }
}
