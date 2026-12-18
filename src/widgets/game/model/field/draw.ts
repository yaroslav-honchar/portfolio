import { pixelWord, type PixelGlyphs } from '@/lib/pixel'

import type { GameState } from './Game'

import { hitObstacle, rules, type Box, type Logo, type Obstacle, type ObstacleKind, type Run } from './core'
import { logoColor, logoPixels, type LogoSpriteOf } from './logos'
import {
  bugSprite,
  calendarSprite,
  catSpriteOffset,
  catSprites,
  failingTestSprite,
  inkCell,
  pixelsPerUnit,
  spriteColors,
  type CatFrame,
  type Sprite,
} from './sprites'
import { technologies } from './tech'

export type Palette = {
  readonly background: string
  readonly ink: string
  readonly muted: string
  readonly panel: string
}

const hudHeight = 14
const hudTextX = 4
const hudTextY = 3
const groundY = hudHeight + rules.fieldHeight * pixelsPerUnit
const groundHeight = 6
const collectedGap = 2
const collectedTop = groundY + groundHeight + collectedGap

export const fieldPixels = {
  width: rules.fieldWidth * pixelsPerUnit,
  height: collectedTop + logoPixels + collectedGap,
} as const

const collectedLeft = Math.floor((fieldPixels.width - (technologies.length * (logoPixels + collectedGap) - collectedGap)) / 2)

export const collectedSlot = (index: number): Box => {
  return { x: collectedLeft + index * (logoPixels + collectedGap), y: collectedTop, width: logoPixels, height: logoPixels }
}

export type FieldFit = {
  // Device pixels per art pixel, always whole.
  readonly scale: number
  readonly width: number
  readonly height: number
  readonly cssWidth: number
  readonly cssHeight: number
}

const strideLength = 0.6
const runFrames = ['run1', 'run2', 'run3'] as const satisfies readonly CatFrame[]

export const catFrame = ({ phase, run }: GameState): CatFrame => {
  if (phase === 'ready') return 'stand'
  if (run.cat.pose !== 'run') return run.cat.pose
  return runFrames[Math.floor(run.distance / strideLength) % runFrames.length]
}

const endings: Record<ObstacleKind, string> = {
  bug: 'a bug got you',
  'failing-test': 'a failing test got you',
  'merge-conflict': 'stopped by a merge conflict',
  deadline: 'a deadline got you',
}

export const endingText = (run: Run) => {
  const obstacle = hitObstacle(run)

  return obstacle ? endings[obstacle.kind] : 'game over'
}

// Use only glyphs of pixelType.ts: it has no capital P, for one.
export const promptLines = ({ phase, run }: GameState, hasTouchKeys = false): readonly string[] => {
  const how = hasTouchKeys ? 'press ↑ jump' : 'Space or tap'

  switch (phase) {
    case 'ready':
      return [`${how} to start`]
    case 'paused':
      return ['paused', `${how} to resume`]
    case 'over':
      return [endingText(run), `final score ${run.score}`, hasTouchKeys ? 'play again below' : 'Space or tap to play again']
    case 'running':
      return []
  }
}

export const scoreText = (score: number, best: number) => (best > 0 ? `best ${best}  score ${score}` : `score ${score}`)

const lineHeight = 12
const panelPadding = 4
const promptLeft = Math.round((rules.catX + rules.catWidth) * pixelsPerUnit) + 6

export const promptBox = (lines: readonly string[]): Box => {
  const width = Math.max(...lines.map((line) => pixelText(line).glyphs.width)) + 2 * panelPadding
  const height = lines.length * lineHeight + 2 * panelPadding - 1

  return {
    x: Math.round((promptLeft + fieldPixels.width - width) / 2),
    y: Math.round(hudHeight + (groundY - hudHeight - height) / 2),
    width,
    height,
  }
}

export const drawField = (context: CanvasRenderingContext2D, state: GameState, palette: Palette, scale: number, logoArt: LogoSpriteOf, isStill = false, hasTouchKeys = false) => {
  const { run } = state

  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.imageSmoothingEnabled = false
  context.fillStyle = palette.background
  context.fillRect(0, 0, fieldPixels.width, fieldPixels.height)

  drawGround(context, run.distance, palette)
  for (const obstacle of run.obstacles) drawObstacle(context, obstacle, palette)
  for (const logo of run.logos) drawLogo(context, logo, palette, logoArt)
  run.collected.forEach((technology, i) => {
    const slot = collectedSlot(i)
    const art = logoArt(technology)

    paintMask(context, art.mask, slot.x, slot.y, logoColor(art.brand, palette))
  })
  const cat = catSprites[catFrame(state)]

  paintSprite(context, cat, toPixels(rules.catX) - catSpriteOffset, groundY - toPixels(run.cat.y) - cat.length, palette)

  // The paused line needs the room of the best.
  const score = scoreText(run.score, state.phase === 'paused' ? 0 : state.best)

  paintText(context, score, fieldPixels.width - hudTextX - pixelText(score).glyphs.width, hudTextY, palette.ink)
  const lines = isStill ? [] : promptLines(state, hasTouchKeys)

  // A panel would hide what the Run resumes into, and the whole prompt would run into the score.
  if (lines.length && state.phase === 'paused') paintText(context, lines[lines.length - 1], hudTextX, hudTextY, palette.ink)
  else if (lines.length) drawPrompt(context, lines, palette)
}

const drawGround = (context: CanvasRenderingContext2D, distance: number, palette: Palette) => {
  context.fillStyle = palette.ink
  context.fillRect(0, groundY, fieldPixels.width, 2)
  context.fillStyle = palette.muted
  const offset = toPixels(distance)

  for (let i = 0; i < 12; i++) {
    const x = (((i * 29 - offset) % fieldPixels.width) + fieldPixels.width) % fieldPixels.width

    context.fillRect(x, groundY + 3 + (i % 2), i % 3 ? 2 : 3, 1)
  }
}

const drawObstacle = (context: CanvasRenderingContext2D, { kind, box }: Obstacle, palette: Palette) => {
  const left = toPixels(box.x)
  const bottom = groundY - toPixels(box.y)

  switch (kind) {
    case 'bug':
      return paintSprite(context, bugSprite, left, bottom - bugSprite.length, palette)
    case 'failing-test':
      return paintSprite(context, failingTestSprite, left, bottom - failingTestSprite.length, palette)
    case 'merge-conflict':
      return drawMergeConflict(context, left, bottom, toPixels(box.width), toPixels(box.height), palette)

    case 'deadline': {
      const top = bottom - calendarSprite.length

      context.fillStyle = palette.ink
      context.fillRect(left + Math.floor(calendarSprite[0].length / 2) - 1, hudHeight, 2, top - hudHeight)
      return paintSprite(context, calendarSprite, left, top, palette)
    }
  }
}

const drawMergeConflict = (context: CanvasRenderingContext2D, left: number, bottom: number, width: number, height: number, palette: Palette) => {
  const top = bottom - height
  const middle = Math.floor(height / 2)

  context.fillStyle = palette.ink
  context.fillRect(left, top, width, height)

  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      context.fillStyle = y === middle ? (x % 3 ? spriteColors.w : spriteColors.k) : Math.floor((x + y) / 3) % 2 ? spriteColors.y : spriteColors.v
      context.fillRect(left + x, top + y, 1, 1)
    }
}

const drawLogo = (context: CanvasRenderingContext2D, { technology, box }: Logo, palette: Palette, logoArt: LogoSpriteOf) => {
  const top = groundY - toPixels(box.y) - toPixels(box.height)
  const art = logoArt(technology)

  paintMask(context, art.mask, toPixels(box.x), top, logoColor(art.brand, palette))
}

export type LogoTileFit = {
  readonly scale: number
  readonly size: number
  readonly cssSize: number
}

export const fitLogoTile = (cssSize: number, devicePixelRatio: number): LogoTileFit => {
  const scale = Math.max(1, Math.round((cssSize * devicePixelRatio) / logoPixels))
  const size = logoPixels * scale

  return { scale, size, cssSize: size / devicePixelRatio }
}

export const drawLogoTile = (context: CanvasRenderingContext2D, mask: Sprite, color: string, scale: number) => {
  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.imageSmoothingEnabled = false
  context.clearRect(0, 0, logoPixels, logoPixels)
  paintMask(context, mask, 0, 0, color)
}

const drawPrompt = (context: CanvasRenderingContext2D, lines: readonly string[], palette: Palette) => {
  const box = promptBox(lines)

  context.fillStyle = palette.ink
  context.fillRect(box.x, box.y, box.width, box.height)
  context.fillStyle = palette.panel
  context.fillRect(box.x + 1, box.y + 1, box.width - 2, box.height - 2)
  lines.forEach((line, i) => {
    const x = box.x + Math.round((box.width - pixelText(line).glyphs.width) / 2)

    paintText(context, line, x, box.y + panelPadding + i * lineHeight, palette.ink)
  })
}

const paintSprite = (context: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, palette: Palette) => {
  sprite.forEach((row, rowIndex) => {
    for (const cells of row.matchAll(/([^.])\1*/g)) {
      const cell = cells[1]

      context.fillStyle = cell === inkCell ? palette.ink : spriteColors[cell as keyof typeof spriteColors]
      context.fillRect(x + cells.index, y + rowIndex, cells[0].length, 1)
    }
  })
}

const paintMask = (context: CanvasRenderingContext2D, mask: Sprite, x: number, y: number, color: string) => {
  context.fillStyle = color
  mask.forEach((row, rowIndex) => {
    for (const cells of row.matchAll(/[^.]+/g)) context.fillRect(x + cells.index, y + rowIndex, cells[0].length, 1)
  })
}

const paintText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) => {
  const word = pixelText(text)

  word.path ??= new Path2D(word.glyphs.path)
  context.save()
  context.translate(x, y)
  context.fillStyle = color
  context.fill(word.path)
  context.restore()
}

// The `Path2D` is made on first paint: Node has none, and tests lay text out there.
const pixelTexts = new Map<string, PixelText>()
const pixelTextLimit = 64

type PixelText = {
  readonly glyphs: PixelGlyphs
  path?: Path2D
}

const pixelText = (text: string): PixelText => {
  const cached = pixelTexts.get(text)

  if (cached) return cached
  if (pixelTexts.size >= pixelTextLimit) pixelTexts.clear()
  const word: PixelText = { glyphs: pixelWord(text) }

  pixelTexts.set(text, word)
  return word
}

const toPixels = (units: number) => {
  return Math.round(units * pixelsPerUnit)
}
