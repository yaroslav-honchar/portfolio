import { pixelWord } from '../pixelType'
import { type Box } from './shareDesk'

// The share image's role line: the Profile title up to its first comma.
export const roleLine = (title: string) => title.split(',')[0].trim()

// Image px per art px of the console's prompts and role line; the name takes the biggest scale that fits.
const promptScale = 1
const roleScale = 2

// Image px.
const consolePadding = { x: 22, y: 12 }
const lineGap = 4

// Art px of the block cursor.
const cursorSize = { width: 6, height: 9 }

const prompt = '> '

type ConsoleLine = { path: string; left: number; top: number; scale: number }

// The console's lines in image px from the glass's corner: `> whoami`, the name a word a line,
// `> cat role.txt`, the role and a prompt with a block cursor, centred down the glass.
export const consoleLayout = (glass: Pick<Box, 'width' | 'height'>, name: string, role: string) => {
  const room = { width: glass.width - 2 * consolePadding.x, height: glass.height - 2 * consolePadding.y }
  const cursorAt = pixelWord(prompt).width + 1
  const linesAt = (nameScale: number) => [
    { ...pixelWord(`${prompt}whoami`), scale: promptScale },
    ...name.split(' ').map((word) => ({ ...pixelWord(word), scale: nameScale })),
    { ...pixelWord(`${prompt}cat role.txt`), scale: promptScale },
    { ...pixelWord(role), scale: roleScale },
    { ...pixelWord(prompt), width: cursorAt + cursorSize.width, scale: promptScale },
  ]
  const heightOf = (lines: ReturnType<typeof linesAt>) => lines.reduce((sum, line) => sum + line.height * line.scale, lineGap * (lines.length - 1))

  const fits = (nameScale: number) => {
    const lines = linesAt(nameScale)

    return heightOf(lines) <= room.height && lines.every((line) => line.width * line.scale <= room.width)
  }

  const nameScale = Array.from({ length: 16 }, (_, index) => index + 1).findLast(fits)

  if (!nameScale) throw new Error('The console text does not fit the glass')
  const lines = linesAt(nameScale)
  const tops = lines.map((_, index) => lines.slice(0, index).reduce((sum, line) => sum + line.height * line.scale + lineGap, 0))
  const offset = Math.round((glass.height - heightOf(lines)) / 2)
  const placed: ConsoleLine[] = lines.map(({ path, scale }, index) => ({ path, left: consolePadding.x, top: offset + tops[index], scale }))
  const last = placed.at(-1)!

  return {
    lines: placed,
    cursor: { left: last.left + cursorAt * last.scale, top: last.top, width: cursorSize.width * last.scale, height: cursorSize.height * last.scale },
  }
}
