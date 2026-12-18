import type { CSSProperties } from 'react'

import { bulbFrame, bulbHitArea, bulbPixel, type BulbTone } from '../model/bulbArt'

export const BULB_TONE_CLASS: Record<BulbTone, string> = {
  halo: 'fill-bulb-halo dark:hidden',
  ray: 'fill-bulb-ray dark:hidden',
  line: 'fill-bulb-line',
  metal: 'fill-bulb-metal',
  metalShade: 'fill-bulb-metal-shade',
  glass: 'fill-bulb-glass',
  shine: 'fill-bulb-shine',
  filament: 'fill-bulb-filament',
}

export const BULB_REST_FRAME = bulbFrame(0)

const px = (value: number) => `${value}px`

export const BULB_HIT_BOX_STYLE = {
  '--hitTop': px(bulbHitArea.top),
  '--hitHeight': px(bulbHitArea.height),
  '--hitLeft': px(bulbHitArea.pointer.left),
  '--hitWidth': px(bulbHitArea.pointer.width),
  '--hitLeftTouch': px(bulbHitArea.touch.left),
  '--hitWidthTouch': px(bulbHitArea.touch.width),
} as CSSProperties

// CSS px. Soft, so the crisp art keeps its edges; the strip leaves room for the larger of the two below the lowest pixel.
const shadow = { down: 1, blur: 3 }
const glow = { blur: 6 }

// One colour per theme is transparent: the dark theme shows the shadow, the light theme the glow.
export const BULB_SHADOW = `drop-shadow(0 ${px(shadow.down)} ${px(shadow.blur)} var(--bulb-shadow)) drop-shadow(0 0 ${px(glow.blur)} var(--bulb-glow))`

export const BULB_STRIP_STYLE = {
  '--bulbDrop': px(Math.max(BULB_REST_FRAME.height * bulbPixel + Math.max(shadow.down + shadow.blur, glow.blur), bulbHitArea.top + bulbHitArea.height)),
} as CSSProperties
