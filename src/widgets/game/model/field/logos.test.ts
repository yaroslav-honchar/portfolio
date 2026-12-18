import { deepEqual, equal, match, ok } from 'node:assert/strict'
import { test, vi } from 'vitest'

import { contrastRatio } from '@/utils/contrast'

import { screenPalette } from '../window/monitor'
import { logoIcons } from './logoIcons'
import {
  logoCell,
  logoColor,
  logoCoverage,
  logoGrey,
  logoPixels,
  logoSprite,
  maskFromPixels,
  minLogoContrast,
} from './logos'
import { technologies, type Technology } from './tech'

const screen = screenPalette

const brandOf = (technology: Technology) => `#${logoIcons[technology].hex}`

test('every Technology has its own Simple Icons logo, titled with its name', () => {
  for (const technology of technologies) {
    const icon = logoIcons[technology]

    ok(icon, `${technology} has no logo`)
    equal(icon.title, technology, `${technology} is paired with the ${icon.title} logo`)
    ok(icon.path.length > 0, `${technology}: empty path`)
    match(icon.hex, /^[0-9A-F]{6}$/i)
  }

  deepEqual(Object.keys(logoIcons).sort(), [...technologies].sort())
  equal(new Set(technologies.map((technology) => logoIcons[technology].path)).size, technologies.length)
})

const pixels = (size: number, alphaAt: (x: number, y: number) => number) =>
  Uint8ClampedArray.from({ length: size * size * 4 }, (_, i) => (i % 4 === 3 ? alphaAt((i >> 2) % size, Math.floor((i >> 2) / size)) : 0))

test('a pixel becomes a filled cell from a quarter coverage on: hard pixels, no partial alpha', () => {
  const mask = maskFromPixels(pixels(4, (x, y) => [0, logoCoverage - 1, logoCoverage, 255][x] * (y < 2 ? 1 : 0)), 4)

  deepEqual(mask, [`..${logoCell}${logoCell}`, `..${logoCell}${logoCell}`, '....', '....'])
})

test('each logo is rasterised once, at the art size, and reused afterwards', () => {
  const calls: { path: string; size: number[]; scale: number[] }[] = []

  vi.stubGlobal('Path2D', class {
    readonly d: string
    constructor(d: string) {
      this.d = d
    }
  })
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = { width: 0, height: 0, getContext: () => context }
      let scale: number[] = []
      const context = {
        scale: (...factors: number[]) => {
          scale = factors
        },
        fill: ({ d }: { d: string }) => calls.push({ path: d, size: [canvas.width, canvas.height], scale }),
        getImageData: (_x: number, _y: number, size: number) => ({ data: pixels(size, (x) => (x === 0 ? 255 : 0)) }),
      }

      return canvas
    },
  })

  for (let frame = 0; frame < 3; frame++) for (const technology of technologies) logoSprite(technology)
  equal(calls.length, technologies.length)
  deepEqual(
    calls.map(({ path }) => path),
    technologies.map((technology) => logoIcons[technology].path),
  )

  for (const { size, scale } of calls) {
    deepEqual(size, [logoPixels, logoPixels])
    deepEqual(scale, [logoPixels / 24, logoPixels / 24], 'the 24-unit icon fills the canvas')
  }

  const art = logoSprite('React')

  equal(art, logoSprite('React'))
  equal(art.brand, brandOf('React'))
  equal(art.mask.length, logoPixels)
  for (const row of art.mask) equal(row, logoCell + '.'.repeat(logoPixels - 1))
})

test('highlighted logos keep their brand colour unless it is below 3:1 on the lit screen; then they take its ink', () => {
  const inked: Technology[] = ['React', 'Claude', 'GitLab']

  for (const technology of technologies) {
    const brand = brandOf(technology)
    const color = logoColor(brand, screen)

    equal(color, inked.includes(technology) ? screen.ink : brand, technology)
    ok(contrastRatio(color, screen.background) >= minLogoContrast, `${technology}: ${color} unreadable on the screen`)
  }

  const faint = logoGrey(screen)

  ok(contrastRatio(faint, screen.background) < minLogoContrast)
  equal(logoColor(faint, screen), screen.ink)
  equal(logoColor(brandOf('React'), { ...screen, background: 'transparent' }), screen.ink)
})

test('the grey of logos not collected yet is visible on the screen yet paler than the ink', () => {
  const grey = logoGrey(screen)

  match(grey, /^#[0-9a-f]{6}$/)
  ok(contrastRatio(grey, screen.background) >= 2, `${grey} on ${screen.background}`)
  ok(contrastRatio(grey, screen.background) < contrastRatio(screen.ink, screen.background) / 2)
  equal(logoGrey({ ...screen, ink: 'oklch(0.9 0 0)' }), screen.muted)
})
