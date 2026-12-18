import { describe, expect, it } from 'vitest'

import { shareDesk } from './shareDesk'

describe('shareDesk', () => {
  const share = { width: 1200, height: 630 }
  const desk = shareDesk()

  it('fits the whole front desk into the share image, with the glass inside the desk', () => {
    const { glass } = desk

    expect(desk.width).toBeLessThanOrEqual(share.width)
    expect(desk.height).toBeLessThanOrEqual(share.height)
    expect(glass.width).toBeGreaterThan(0)
    expect(glass.left >= 0 && glass.top >= 0 && glass.left + glass.width <= desk.width && glass.top + glass.height <= desk.height).toBe(true)
  })
})
