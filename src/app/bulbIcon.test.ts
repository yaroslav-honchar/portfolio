import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { themeColor } from '@/lib/theme'
import { bulbCord, bulbFrame, bulbTones } from '@/widgets/layout'

import { bulbColor, type Crop, glassCrop, litBulbCrop } from './bulbIcon'

type Cell = { tone: string; column: number; row: number }

const frame = bulbFrame(0)
const centre = (frame.width - 1) / 2

const cells: Cell[] = bulbTones.flatMap((tone) =>
  [...frame.paths[tone].matchAll(/M(\d+) (\d+)h(\d+)/g)].flatMap(([, start, row, run]) =>
    Array.from({ length: Number(run) }, (_, index) => ({ tone, column: Number(start) + index - centre, row: Number(row) })),
  ),
)

const outside = (crop: Crop, shown: Cell[]) =>
  shown.filter(({ column, row }) => column < crop.left || column >= crop.left + crop.width || row < crop.top || row >= crop.top + crop.height)

describe('the crops show the bulb art at rest', () => {
  it('lit crop holds every pixel of every tone below the cord', () => {
    expect(cells.length).toBeGreaterThan(0)
    expect(outside(litBulbCrop, cells.filter(({ row }) => row >= bulbCord))).toEqual([])
  })

  it('glass crop holds the glass, its halo and the cap, every tone but the rays, below the cord', () => {
    expect(outside(glassCrop, cells.filter(({ tone, row }) => tone !== 'ray' && row >= bulbCord))).toEqual([])
  })
})

describe('the icon colours copy the tokens of src/app/globals.css', () => {
  const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8')
  const rule = (selector: string) => css.match(new RegExp(`(?:^|[\\s};])${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
  const light = rule('html')
  const dark = rule('html\\.dark')
  const token = (declarations: string, name: string) => declarations.match(new RegExp(`--${name}:\\s*(#[0-9a-f]+)`))?.[1]
  const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

  it('finds the html and html.dark rules', () => {
    expect(light, 'globals.css: no `html { … }` rule with --bulb-glass').toContain('--bulb-glass')
    expect(dark, 'globals.css: no `html.dark { … }` rule with --bulb-glass').toContain('--bulb-glass')
  })

  it.each(bulbTones)('lit bulb tone %s equals the light --bulb token', (tone) => {
    expect(bulbColor.tones[tone]).toBe(token(light, `bulb-${kebab(tone)}`))
  })

  it('glow equals the light --bulb-glow', () => {
    expect(bulbColor.glow).toBe(token(light, 'bulb-glow'))
  })

  it('the dark background equals the dark --bg', () => {
    expect(themeColor.dark).toBe(token(dark, 'bg'))
  })
})
