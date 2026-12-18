// `.` is transparent, `o` the palette's ink, other letters are `spriteColors`.
import { catColors, palette } from '@/lib/pixel/desk'

export const pixelsPerUnit = 12

const hex = (value: string) => {
  return `#${value}`
}

export const spriteColors = {
  k: hex(palette.ink),
  f: hex(catColors.fur),
  l: hex(catColors.light),
  s: hex(catColors.stripe),
  p: hex(catColors.paw),
  g: hex(palette.green),
  w: hex(palette.white),
  r: hex(palette.rust),
  y: hex(palette.gold),
  v: hex(palette.purple),
} as const

export const inkCell = 'o'

export type Sprite = readonly string[]

const catBody = [
  '..........o....o',
  '..........ofoofo',
  'oo........offffo',
  'os........offkfo',
  '.osoooooooffffpo',
  '..ofsffsfffffppo',
  '..offfffffffffo.',
  '..olllllllllllo.',
  '..ooooooooooooo.',
]

export const catSprites = {
  stand: [...catBody, '...ff......ff...', '...ff......ff...', '...oo......oo...'],
  run1: [...catBody, '...ff......ff...', '..ff........ff..', '..oo........oo..'],
  run2: [...catBody, '....ff....ff....', '....ff....ff....', '....oo....oo....'],
  run3: [...catBody, '....ff....ff....', '.....ff..ff.....', '.....oo..oo.....'],
  jump: [...catBody, '..ff........ff..', '.ff..........ff.', 'oo............oo'],
  duck: [
    '...........o..o.',
    '..........ofoofo',
    'oo.ooooooooffffo',
    '.osffsffsffffkfo',
    '..olllllllllllpo',
    '..ooooooooooooo.',
    '..oo.......oo...',
  ],
} as const satisfies Record<string, Sprite>

export type CatFrame = keyof typeof catSprites

export const catSpriteOffset = 3

export const bugSprite: Sprite = [
  '..o.....o..',
  '...o...o...',
  '..ooooooo..',
  '.okgggggko.',
  'ogggggggggo',
  '.ooooooooo.',
  '.o.o.o.o.o.',
]

export const failingTestSprite: Sprite = [
  'oooooooo',
  'orrrrrro',
  'orwrrwro',
  'orrwwrro',
  'orrwwrro',
  'orwrrwro',
  'orrrrrro',
  'oooooooo',
  '...oo...',
  '...oo...',
  '...oo...',
  '...oo...',
  '...oo...',
  '...oo...',
  '...oo...',
  '..oooo..',
]

export const calendarSprite: Sprite = [
  '...o......o...',
  'oooooooooooooo',
  'orrrrrrrrrrrro',
  'orrrrrrrrrrrro',
  'oooooooooooooo',
  'owwwwwwwwwwwwo',
  'owkwkwkwkwkwwo',
  'owwwwwwwwwwwwo',
  'owkwkwkwkwrrwo',
  'owwwwwwwwwwwwo',
  'owkwkwkwkwkwwo',
  'oooooooooooooo',
]
