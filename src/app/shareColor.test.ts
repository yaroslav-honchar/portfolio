import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { shareColor } from './shareColor'

describe('shareColor copies the tokens of src/app/globals.css', () => {
  const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8')
  const dark = css.match(/(?:^|[\s};])html\.dark\s*\{([^}]*)\}/)?.[1] ?? ''
  const token = (declarations: string, name: string) => declarations.match(new RegExp(`--${name}:\\s*(#[0-9a-f]+)`))?.[1]

  it('finds the html.dark rule', () => {
    expect(dark, 'globals.css: no `html.dark { … }` rule with --ink').toContain('--ink')
  })

  it.each(['ink', 'dots'] as const)('%s equals the dark token', (name) => {
    expect(shareColor[name]).toBe(token(dark, name))
  })

  it('sparkle equals --color-sparkle', () => {
    expect(shareColor.sparkle).toBe(token(css, 'color-sparkle'))
  })
})
