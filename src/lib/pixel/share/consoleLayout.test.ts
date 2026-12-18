import { describe, expect, it } from 'vitest'

import { consoleLayout, roleLine } from './consoleLayout'
import { shareDesk } from './shareDesk'

describe('roleLine', () => {
  it('keeps the title up to its first comma', () => {
    expect(roleLine('TypeScript Engineer, AI Native')).toBe('TypeScript Engineer')
  })

  it('keeps a title without a comma whole', () => {
    expect(roleLine('Frontend Engineer')).toBe('Frontend Engineer')
  })
})

describe('consoleLayout', () => {
  const { glass } = shareDesk()

  it('keeps every console line and the cursor on the share desk glass', () => {
    const { lines, cursor } = consoleLayout(glass, 'Yaroslav Honchar', 'TypeScript Engineer')

    expect(lines).toHaveLength(6)
    expect(cursor.left >= 0 && cursor.left + cursor.width <= glass.width).toBe(true)
    for (const line of lines) expect(line.top).toBeGreaterThanOrEqual(0)
    expect(cursor.top + cursor.height).toBeLessThanOrEqual(glass.height)
    expect(cursor.top).toBeGreaterThan(lines[4].top)
  })

  it('gives the name the biggest scale the glass holds', () => {
    const scaleOf = (room: { width: number; height: number }) => consoleLayout(room, 'Yaroslav Honchar', 'TypeScript Engineer').lines[1].scale

    expect(scaleOf({ width: 600, height: 400 })).toBeGreaterThan(scaleOf(glass))
    expect(() => consoleLayout({ width: 100, height: 60 }, 'Yaroslav Honchar', 'TypeScript Engineer')).toThrow()
  })
})
