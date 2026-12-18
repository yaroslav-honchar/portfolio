import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { themeColor } from './theme'

// The share image and the apple icon are drawn on `themeColor.dark`; the browser bar takes both.
describe('themeColor equals the --bg of each theme in src/app/globals.css', () => {
  const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8')
  const rule = (selector: string) => css.match(new RegExp(`(?:^|[\\s};])${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
  const bg = (selector: string) => rule(selector).match(/--bg:\s*(#[0-9a-f]+)/)?.[1]

  it('light', () => {
    expect(themeColor.light).toBe(bg('html'))
  })

  it('dark', () => {
    expect(themeColor.dark).toBe(bg('html\\.dark'))
  })
})
