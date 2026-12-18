import { swingRules } from './bulbSwing'

// CSS px per art pixel.
export const bulbPixel = 2

export type BulbTone = 'halo' | 'ray' | 'line' | 'metal' | 'metalShade' | 'glass' | 'shine' | 'filament'
export const bulbTones: readonly BulbTone[] = ['halo', 'ray', 'line', 'metal', 'metalShade', 'glass', 'shine', 'filament']

export const bulbCord = 22

const sprite = [
  '.....ooo.....',
  '....ommmo....',
  '....odddo....',
  '....ommmo....',
  '....odddo....',
  '...ooooooo...',
  '..oggfgfggo..',
  '.ohhgfgfgggo.',
  '.ohggfgfgggo.',
  'ohggfffffgggo',
  'ohggggggggggo',
  'ogggggggggggo',
  '.ogggggggggo.',
  '..ogggggggo..',
  '...ooooooo...',
] as const
const spriteTone: Record<string, BulbTone> = { o: 'line', m: 'metal', d: 'metalShade', g: 'glass', h: 'shine', f: 'filament' }
const spriteMiddle = 6
const glassTop = 6
const glassCentre = 10
// [column from the middle, row of the sprite]
const rays = [
  [-10, 10], [-9, 10], [9, 10], [10, 10],
  [-9, 3], [-8, 4], [8, 4], [9, 3],
  [-8, 17], [-7, 16], [7, 16], [8, 17],
  [0, 17], [0, 18],
] as const

// CSS px. `top` keeps clear of the header's items;
// `touchRight` is all the room right of the cord on a 352px phone.
const hit = { top: 4, belowGlass: 4, pointerWidth: 30, touchWidth: 44, touchRight: 14 }

export type BulbFrame = {
  readonly width: number
  readonly height: number
  readonly left: number
  readonly paths: Readonly<Record<BulbTone, string>>
}

export const bulbHitArea = {
  top: hit.top,
  height: (bulbCord + sprite.length) * bulbPixel + hit.belowGlass - hit.top,
  pointer: { left: -hit.pointerWidth / 2, width: hit.pointerWidth },
  touch: { left: hit.touchRight - hit.touchWidth, width: hit.touchWidth },
} as const

export const bulbReach = (bulbCord + glassCentre) * bulbPixel

export const snapAngle = (angle: number) => {
  const length = bulbCord + glassCentre
  const across = Math.round(length * Math.sin(angle))

  return across === 0 ? 0 : Math.asin(across / length)
}

const frames = new Map<number, BulbFrame>()

export const bulbFrame = (angle: number): BulbFrame => {
  const drawn = snapAngle(angle)
  let frame = frames.get(drawn)

  if (!frame) {
    frame = traceFrame(drawn)
    frames.set(drawn, frame)
  }

  return frame
}

const traceFrame = (drawn: number): BulbFrame => {
  const cos = Math.cos(drawn)
  const sin = Math.sin(drawn)
  const rows = Array.from({ length: model.height }, (_, row) =>
    Array.from({ length: model.width }, (_, index) => {
      const x = index - model.half
      const y = row + 0.5

      return drawn === 0 ? model.restTone(x, row) : model.toneAt(x * cos - y * sin, x * sin + y * cos)
    }),
  )

  return { width: model.width, height: model.height, left: -(model.half + 0.5) * bulbPixel, paths: tracePaths(rows) }
}

type Model = {
  restTone(column: number, row: number): BulbTone | undefined
  toneAt(x: number, y: number): BulbTone | undefined
  half: number
  width: number
  height: number
}

const enlargePasses = 3

const key = (column: number, row: number) => `${column},${row}`

const buildModel = (cord: number): Model => {
  const tones = new Map<string, BulbTone>()

  for (let row = 0; row < cord; row++) tones.set(key(0, row), 'line')
  sprite.forEach((line, row) => {
    for (let column = 0; column < line.length; column++) {
      const tone = spriteTone[line[column]]

      if (tone) tones.set(key(column - spriteMiddle, cord + row), tone)
    }
  })
  for (const [column, row] of haloCells()) tones.set(key(column, cord + row), 'halo')
  for (const [column, row] of rays) tones.set(key(column, cord + row), 'ray')

  const cells = [...tones.keys()].map((cell) => cell.split(',').map(Number))
  const side = Math.max(...cells.map(([column]) => Math.abs(column))) + 1
  const height = Math.max(...cells.map(([, row]) => row)) + 2
  let picture = Array.from({ length: height }, (_, row) => Array.from({ length: 2 * side + 1 }, (_, index) => tones.get(key(index - side, row))))

  for (let pass = 0; pass < enlargePasses; pass++) picture = scale2x(picture)
  const scale = 2 ** enlargePasses
  const toneAt = (x: number, y: number) => picture[Math.floor(y * scale)]?.[Math.floor((x + side + 0.5) * scale)]

  const length = cord + glassCentre
  const steps = Math.ceil(length * Math.sin(swingRules.maxAngle))
  const reach = Math.min(1, steps / length)
  const turnedExtent = cells.map(([column, row]) => [Math.abs(column) + 0.5, row + 1])
  const half = Math.ceil(Math.max(...turnedExtent.map(([across, down]) => across * Math.sqrt(1 - reach ** 2) + down * reach)))
  const tall = Math.ceil(Math.max(...turnedExtent.map(([across, down]) => down + across * reach)))

  return { restTone: (column, row) => tones.get(key(column, row)), toneAt, half, width: 2 * half + 1, height: tall }
}

const scale2x = <T>(picture: T[][]): T[][] => {
  const out: T[][] = []

  picture.forEach((cells, row) => {
    const top: T[] = []
    const bottom: T[] = []

    cells.forEach((centre, column) => {
      const up = picture[row - 1]?.[column] ?? centre
      const down = picture[row + 1]?.[column] ?? centre
      const left = column > 0 ? cells[column - 1] : centre
      const right = column < cells.length - 1 ? cells[column + 1] : centre
      const isEdge = up !== down && left !== right

      top.push(isEdge && left === up ? up : centre, isEdge && up === right ? right : centre)
      bottom.push(isEdge && left === down ? left : centre, isEdge && down === right ? down : centre)
    })
    out.push(top, bottom)
  })
  return out
}

const haloCells = () => {
  const isFilled = (column: number, row: number) => sprite[row]?.[column + spriteMiddle] !== undefined && sprite[row][column + spriteMiddle] !== '.'
  const cells: [number, number][] = []

  for (let row = glassTop; row <= sprite.length; row++)
    for (let column = -spriteMiddle - 1; column <= spriteMiddle + 1; column++) {
      if (isFilled(column, row)) continue
      const touchesGlass = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => row + dy >= glassTop && isFilled(column + dx, row + dy)))

      if (touchesGlass) cells.push([column, row])
    }

  return cells
}

const model = buildModel(bulbCord)

const tracePaths = (rows: (BulbTone | undefined)[][]): Record<BulbTone, string> => {
  const paths = Object.fromEntries(bulbTones.map((tone) => [tone, ''])) as Record<BulbTone, string>

  rows.forEach((cells, row) => {
    let start = 0

    for (let column = 1; column <= cells.length; column++) {
      if (column < cells.length && cells[column] === cells[start]) continue
      const tone = cells[start]

      if (tone) paths[tone] += `M${start} ${row}h${column - start}v1h${start - column}z`
      start = column
    }
  })
  return paths
}
