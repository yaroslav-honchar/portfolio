import { deepEqual, doesNotThrow, equal, notEqual, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { navSections } from '@/config/sections'
import { featuredCaseList } from '@/content'

import { pixelWord } from './pixelType'

const WORDS = ['Selected work', 'Education', ...featuredCaseList.map(({ metric }) => metric)]
const MENU_LABELS = navSections.map((section) => section.label)
const USED_GLYPHS = [...new Set(WORDS.join('').replaceAll(' ', ''))]
const EXCEPTION_WIDTHS: Record<string, number> = { i: 3, l: 3, t: 6, r: 6, k: 6, '1': 6, '–': 5, m: 8 }
const DESCENDERS = ['p']

test('the headings, every menu link label and every Case metric render', () => {
  for (const word of [...WORDS, ...MENU_LABELS]) doesNotThrow(() => pixelWord(word), `"${word}" has a character without a glyph`)
})

test('every glyph the headings and metrics use is drawn 9 rows high (11 with a descender) and 7 columns wide unless listed', () => {
  for (const glyph of USED_GLYPHS) {
    const { height, width, path } = pixelWord(glyph)

    equal(height, DESCENDERS.includes(glyph) ? 11 : 9, `"${glyph}" is ${height} rows high`)
    equal(width, EXCEPTION_WIDTHS[glyph] ?? 7, `"${glyph}" is ${width} columns wide`)
    notEqual(path, '', `"${glyph}" draws nothing`)
  }
})

const cellsOf = (glyph: string): Set<string> => {
  const cells = new Set<string>()

  for (const [, x, y, run] of pixelWord(glyph).path.matchAll(/M(\d+) (\d+)h(\d+)/g))
    for (let dx = 0; dx < Number(run); dx++) cells.add(`${Number(x) + dx},${y}`)
  return cells
}

const partsOf = (cells: Set<string>): Set<string>[] => {
  const left = new Set(cells)
  const parts: Set<string>[] = []

  for (const start of cells) {
    if (!left.has(start)) continue
    const part = new Set<string>()
    const queue = [start]

    left.delete(start)

    while (queue.length > 0) {
      const cell = queue.pop()!

      part.add(cell)
      const [x, y] = cell.split(',').map(Number)

      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++) {
          const next = `${x + dx},${y + dy}`

          if (left.delete(next)) queue.push(next)
        }
    }

    parts.push(part)
  }

  return parts
}

const ring = (x0: number, y0: number) => {
  const cells = new Set<string>()

  for (let x = x0; x < x0 + 3; x++) for (let y = y0; y < y0 + 3; y++) if (x !== x0 + 1 || y !== y0 + 1) cells.add(`${x},${y}`)
  return cells
}

test('% sits on the digits’ grid: as high and wide as "0", from the top row to the baseline', () => {
  const percent = pixelWord('%')
  const zero = pixelWord('0')

  equal(percent.height, zero.height)
  equal(percent.width, zero.width)
  const rows = [...cellsOf('%')].map((cell) => Number(cell.split(',')[1]))

  equal(Math.min(...rows), 0)
  equal(Math.max(...rows), zero.height - 1)
})

test('% is two open 3×3 rings and a slash at least two pixels thick, none of them touching', () => {
  const parts = partsOf(cellsOf('%'))

  equal(parts.length, 3, 'the rings and the slash must not touch, even at a corner')
  const sameCells = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((cell) => b.has(cell))
  const topRing = parts.find((part) => sameCells(part, ring(0, 0)))
  const bottomRing = parts.find((part) => sameCells(part, ring(4, 6)))

  ok(topRing, 'no open ring in the top-left corner')
  ok(bottomRing, 'no open ring in the bottom-right corner')

  const slash = parts.find((part) => part !== topRing && part !== bottomRing)!
  const byRow = new Map<number, number[]>()

  for (const cell of slash) {
    const [x, y] = cell.split(',').map(Number)

    byRow.set(y, [...(byRow.get(y) ?? []), x])
  }

  equal(byRow.size, 9, 'the slash runs the full height')
  for (const [y, xs] of byRow) ok(xs.length >= 2, `the slash is one pixel thin on row ${y}`)
  ok(Math.min(...byRow.get(0)!) > Math.max(...byRow.get(8)!))
})

test('the controls hint glyphs are 9 rows high, no wider than 7, and the arrows mirror each other', () => {
  for (const glyph of ['/', '↑', '↓', '·', ':', '=']) {
    const { height, width, path } = pixelWord(glyph)

    equal(height, 9, `"${glyph}" is ${height} rows high`)
    ok(width <= 7, `"${glyph}" is ${width} columns wide`)
    notEqual(path, '', `"${glyph}" draws nothing`)
  }

  const flipped = new Set([...cellsOf('↑')].map((cell) => {
    const [x, y] = cell.split(',').map(Number)

    return `${x},${8 - y}`
  }))

  deepEqual(flipped, cellsOf('↓'))
  equal(partsOf(cellsOf('/')).length, 1)
})

test('the console prompt > sits on the lowercase rows, 9 rows high, and points right as one stroke', () => {
  const { height, width } = pixelWord('>')
  const cells = [...cellsOf('>')].map((cell) => cell.split(',').map(Number))
  const rows = cells.map(([, y]) => y)

  equal(height, 9)
  ok(width <= 7, `">" is ${width} columns wide`)
  equal(Math.min(...rows), 2)
  equal(Math.max(...rows), 8)
  equal(partsOf(cellsOf('>')).length, 1)
  const tip = Math.max(...cells.map(([x]) => x))

  deepEqual(cells.filter(([x]) => x === tip).map(([, y]) => y), [5])
})
