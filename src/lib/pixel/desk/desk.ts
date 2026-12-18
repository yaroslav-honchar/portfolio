import type { CatPose } from './deskCat'

export const faces = ['smile', 'check', 'audio', 'globe', 'speedometer', 'atom', 'priceTag'] as const
export type Face = (typeof faces)[number]

// 10 and up are the keyboard's keys: 10 + the key's index.
export const DeskRole = { Computer: 1, Keyboard: 2, Mouse: 3, Plant: 4, Mug: 5, Cat: 6 } as const

export type DeskBox = {
  part: string
  role: number
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  c: string
  opts: number
}

export type DeskFrame = {
  pixels: Uint8ClampedArray<ArrayBuffer>
  ids: Uint8Array
  project: (x: number, y: number, z: number) => [number, number, number]
}

type Vec3 = [number, number, number]

export const palette: Record<string, string> = {
  ink: '282335', deep: '18192c', milk: 'fff3d4', cream: 'f3dab6', beige: 'd3ae95', shade: 'a88380', rim: '765968', rust: 'c24b2d', coral: 'f56637', gold: 'ffac42', butter: 'ffe18e', foam: 'f8f6df',
  well: '18353e', glass: '174449', scan: '1e4c4a', glint: '4c7370',
  green: '6fcf6b', mint: '81ffb0', pine: '287052', jade: '3aa469', leaf: 'a4e35d', gum: 'ffc0ae', sky: '80d1e4', blue: '4384b8', lilac: 'aea5ee', purple: '8372bd', coffee: '654042', white: 'fffdf3',
}

export const catColors = { fur: 'ff933e', light: 'ffb454', stripe: 'e66832', paw: 'ffefcd' } as const

const bits: Record<Face, string[]> = {
  smile: ['.......................', '....##...........##....', '....##...........##....', '....##...........##....', '.......................', '.......................', '.......##.....##.......', '........#######........', '.......................'],
  check: ['...........', '.........##', '........###', '.......###.', '##....###..', '###..###...', '.######....', '..####.....', '...##......'],
  audio: ['......#......', '...#..#......', '...#..#..#...', '#..#..#..#..#', '#..#..#..#..#', '...#..#..#...', '...#..#......', '......#......'],
  globe: ['...#####...', '.##..#..##.', '.#..#.#..#.', '#...#.#...#', '#...#.#...#', '###########', '#...#.#...#', '#...#.#...#', '.#..#.#..#.', '.##..#..##.', '...#####...'],
  speedometer: ['....#####....', '..##.....##..', '.#.........#.', '#........#..#', '#.......#...#', '#......#....#', '#....###....#', '##.........##'],
  atom: ['....#####....', '...#.....#...', '...#.....#...', '..#########..', '.#.#..#..#.#.', '#..#.###.#..#', '.#.#..#..#.#.', '..#########..', '...#.....#...', '...#.....#...', '....#####....'],
  priceTag: ['....#########', '...#........#', '..#.....###.#', '.#.###..#...#', '#..#.#..###.#', '.#.###....#.#', '..#.....###.#', '...#........#', '....#########'],
}

const blinkFace = ['.......................', '.......................', '.......................', '...####.........####...', ...bits.smile.slice(4)]

const mugSign = ['......#....', '..#...#.#..', '.#...#...#.', '#....#....#', '.#...#...#.', '..#.#...#..', '....#......']

export const monitorGlass = { x: 0, y: 25.75, z: 18.05, w: 31.5, h: 19, d: 0.17 } as const

// Centimetres; keep in step with the Computer's boxes in `buildDesk`.
export const monitorBounds = { left: -21.75, right: 21.75, bottom: 8.7, top: 40.85, back: 4, front: 18.2 } as const

export const monitorChin = { left: -14.4, right: 10, bottom: 9.85, top: 13.2, z: 16 } as const

// `line` scrolls the code up by whole lines.
export type DeskCode = { line: number; isCursorOn: boolean }

// One puff per steam column over the mug: how many cells it has risen, or null for none.
export type DeskSteam = readonly (number | null)[]

export type DeskState = {
  face?: Face
  time?: number
  activeKey?: number
  screen?: string | null
  plantSway?: number
  steam?: DeskSteam
  code?: DeskCode | null
}

// Runs of [column, length, colour] in centimetres from the screen's left edge.
const codeLines: (readonly [number, number, string])[][] = [
  [[0, 4, 'coral'], [5, 7, 'sky']],
  [[2, 9, 'gold']],
  [[2, 3, 'lilac'], [6, 10, 'leaf']],
  [[4, 6, 'sky'], [11, 4, 'gold']],
  [[4, 12, 'leaf']],
  [[2, 2, 'coral']],
  [[0, 5, 'lilac'], [6, 5, 'sky']],
  [[2, 8, 'gold'], [11, 6, 'mint']],
  [[2, 14, 'leaf']],
  [[0, 2, 'coral']],
]

const codeRows = 8
const steamColumns = [-2.5, 0.5, 2.5]

export const buildDesk = (cat: CatPose, { face: mode = 'smile', time = 0, activeKey: active = -1, screen = null, plantSway = 0, steam = [], code = null }: DeskState = {}): DeskBox[] => {
  const meshes: DeskBox[] = []
  let part = ''
  let role = 0

  const group = (name: string, id: number) => {
    part = name
    role = id
  }

  const b = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, opts = 0) => {
    meshes.push({ part, role, x, y, z, w, h, d, c: palette[c] || c, opts })
  }

  const brick = (x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: string) => {
    b(x, y, z, w, h - 2 * r, d, c)
    b(x, y, z, w - 2 * r, h, d, c)
    b(x, y, z, w, h, d - 2 * r, c)
  }

  const path = (pts: Vec3[], w: number, c: string) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]
      const z = pts[i]
      const n = Math.ceil((Math.hypot(...a.map((v, j) => v - z[j])) * 1.35) / w)

      for (let k = 0; k <= n; k++) {
        const [px, py, pz] = a.map((v, j) => v + ((z[j] - v) * k) / n)

        b(px, py, pz, w, w, w, c)
      }
    }
  }

  const paint = (pattern: string[], x: number, y: number, z: number, size: number, color: string, glow = false) => {
    const w = pattern[0].length
    const h = pattern.length

    pattern.forEach((row, i) => {
      for (const r of row.matchAll(/#+/g))
        b(x + (r.index + r[0].length / 2 - w / 2) * size, y + (h / 2 - i - 0.5) * size, z, r[0].length * size, size, 0.18, color, glow ? 2 : 0)
    })
  }

  group('Computer', DeskRole.Computer)
  for (const x of [-15, 15]) for (const z of [-8, 10]) b(x, 0.65, z, 6, 1.3, 4, 'ink')
  brick(0, 5.2, 0, 42, 8, 27, 1, 'beige')
  b(0, 8.7, 0, 40, 0.8, 26, 'ink')
  brick(0, 5, 13, 42, 7.3, 2.4, 0.7, 'cream')
  b(0, 7.95, 14.18, 40, 0.65, 0.25, 'milk')
  for (let x = -18; x <= -9; x += 1.65) b(x, 4.9, 14.23, 0.82, 3.55, 0.3, 'rim')
  for (let i = 0; i < 5; i++) b(-5.3 + i * 0.72, 5.3, 14.28, 0.72, 2.2, 0.22, ['coral', 'gold', 'leaf', 'sky', 'purple'][i])
  b(9, 5.3, 14.24, 17, 1.35, 0.2, 'ink')
  b(9, 4.55, 14.25, 17, 0.32, 0.2, 'beige')
  b(15, 3.02, 14.3, 3, 1, 0.6, 'shade')
  b(15, 3.25, 14.66, 2.8, 0.72, 0.24, 'milk')
  for (let z = -10; z < 4; z += 1.6) b(21, 5, z, 0.2, 3.4, 0.8, 'rim')
  b(0, 9.12, -0.6, 38, 1.3, 22, 'shade')
  brick(0, 24.5, -4, 38, 30, 22, 1.9, 'beige')
  brick(0, 24.5, -13, 33, 26, 10, 1.2, 'beige')
  for (let i = 0; i < 10; i++) b(19, 31.8, -11.6 + 1.55 * i, 0.35, 7, 0.83, 'rim')
  for (let i = 0; i < 8; i++) b(19, 14.4, -11.6 + 1.55 * i, 0.35, 3.5, 0.83, 'rim')
  for (let i = 0; i < 13; i++) b(9 + i * 0.72, 39.6, -7, 0.35, 0.3, 7, 'shade')
  brick(0, 24.7, 10, 43, 32, 12, 1.25, 'cream')
  b(0, 40.5, 10, 40, 0.65, 10, 'milk')
  b(-20.9, 24.8, 15.95, 0.7, 29, 0.28, 'milk')
  b(0, 39.95, 15.98, 40, 0.78, 0.26, 'milk')
  b(0, 9.42, 16, 40, 0.68, 0.26, 'beige')
  b(21.54, 24.7, 8, 0.35, 29, 0.7, 'shade')
  brick(0, 25.9, 16.05, 38.8, 25.2, 1.12, 1.25, 'shade')
  brick(0, 25.8, 16.56, 36.8, 23.7, 1.12, 1.2, 'rim')
  brick(0, 25.7, 17, 35.6, 22.4, 1.3, 1.25, 'deep')
  brick(0, 25.6, 17.42, 33.6, 20.6, 1.1, 1.14, 'well')
  b(monitorGlass.x, monitorGlass.y, monitorGlass.z, monitorGlass.w, monitorGlass.h, monitorGlass.d, screen ?? 'glass', 2)

  if (!screen) {
    for (let i = 0; i < 18; i++) b(0, 17 + i, 18.17, 31.55, 0.36, 0.1, 'scan', 2)
    for (let i = 0; i < 3; i++) b(-14 + i, 31.5 + i, 18.32, 1, 1, 0.12, 'glint', 2)
    b(-10, 33.5, 18.3, 4, 1, 0.12, 'glint', 2)
    b(11.9, 17.7, 18.3, 3, 0.6, 0.11, '40655f', 2)

    if (code) {
      const rowAt = (row: number) => codeLines[(code.line + row) % codeLines.length]

      for (let row = 0; row < codeRows; row++)
        for (const [at, length, color] of rowAt(row)) b(-13.5 + at + length / 2, 33 - row * 2, 18.45, length, 1, 0.12, color, 2)
      const [at, length] = rowAt(codeRows - 1).at(-1)!

      if (code.isCursorOn) b(-13.5 + at + length + 1, 33 - (codeRows - 1) * 2, 18.45, 1, 1.4, 0.12, 'white', 2)
    } else {
      const face = mode === 'smile' && time % 6800 > 6490 ? blinkFace : bits[mode]

      paint(face, 0, 25.6, 18.5, mode === 'smile' ? 1.04 : 1.42, 'mint', true)
    }
  }

  b(-16.9, 11.02, 16.1, 4, 1.5, 0.35, 'beige')
  b(-17.7, 11.1, 16.32, 1.2, 1.2, 0.4, 'coral')
  b(-16.2, 11.1, 16.32, 1.2, 1.2, 0.4, 'gold')
  b(16, 11.22, 16.32, 4.1, 1.92, 0.8, 'ink')
  b(16, 11.35, 16.73, 3.4, 1.4, 0.55, 'beige')
  b(11.25, 11.24, 16.39, 1.55, 1.22, 0.44, 'mint', 2)
  for (const [i, t] of ['..###.', '.###..', '###...', '######', '...##.', '..##..', '..#...'].entries())
    for (const [j, l] of [...t].entries()) if (l === '#') b(19.3, 26 - i, -4 - j, 0.28, 1, 1, 'gold')

  group('Keyboard', DeskRole.Keyboard)
  path([[-14, 1.1, 11], [-17, 1, 16], [-16, 1, 18], [-10, 1, 19], [-9, 1, 22]], 0.85, 'rim')
  brick(-1, 1.65, 29, 43, 3.2, 14, 1, 'beige')
  b(-1, 3.1, 29, 42.4, 1, 13.4, 'cream')
  b(-1, 3.65, 29, 40, 0.2, 11.3, 'rim')

  for (let i = 0; i < 4; i++) {
    const widths = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2],
      [1, 1.5, 1, 7, 1.5, 1, 1, 1],
    ][i]
    let x = -20.8

    widths.forEach((n, j) => {
      const w = n * 2.64
      const z = 24.95 + i * 2.72
      const k = i * 16 + j

      role = 10 + k
      const c =
        j === 0 && i === 0 ? 'coral'
        : j === 12 && i === 2 ? 'gold'
        : j === 3 && i === 3 ? 'foam'
        : i === 3 && j >= 5 ? ['sky', 'lilac', 'coral'][j - 5]
        : n > 1 || i === 3 ? 'beige'
        : 'milk'
      const lift = k === active ? -0.85 : 0

      b(x + w / 2, 4.24 + lift, z, w - 0.19, 1.4, 2.45, c === 'milk' ? 'beige' : 'shade')
      b(x + w / 2, 4.99 + lift, z, w - 0.4, 0.65, 2.24, c)
      if (i < 3) b(x + w / 2 - 0.22, 5.35 + lift, z - 0.2, 0.65, 0.12, 0.48, 'shade')
      x += w
    })
  }

  group('Mouse', DeskRole.Mouse)
  path([[18, 0.7, -2], [25, 0.65, -1], [26, 0.65, 5], [24, 0.65, 16], [26, 0.65, 20], [27, 0.65, 23]], 0.84, 'rim')
  brick(27, 1.7, 27, 7, 3.3, 10, 0.88, 'beige')
  b(27, 3, 27, 6.6, 2, 8.9, 'cream')
  b(27, 4, 28.7, 6, 0.45, 4.5, 'milk')
  b(27, 4.12, 24.7, 6, 0.35, 3.1, 'shade')
  for (const x of [25.45, 28.55]) b(x, 4.43, 24.62, 2.85, 0.45, 3.12, 'milk')

  group('Plant', DeskRole.Plant)
  const px = -33
  const pz = 3
  const plantHeight = 17

  b(px, 1, pz, 10, 2, 10, 'rust')
  b(px, 5, pz, 12, 8, 12, 'coral')
  b(px, 9, pz, 14, 3.6, 14, 'rust')
  b(px, 10, pz, 14.3, 2.6, 14.3, 'coral')
  b(px, 11.4, pz, 12, 0.5, 12, 'coffee')
  b(px, 11.24, pz + 7, 14, 0.62, 0.48, 'gold')
  b(px - 4, 5, pz + 6, 1, 4, 0.2, 'ff9455')

  for (let i = 0; i < 11; i++) {
    const a = i * 2.4
    const d = i === 0 ? 1 : i < 5 ? 6 : 11
    const height = i === 0 ? 17 : i < 5 ? 13 : 7 + (i % 3)

    for (let n = 0; n < 8; n++) {
      const t = (n + 0.5) / 8
      const w = [2.6, 3, 4, 4.6, 4.4, 3.8, 2.9, 1.7][n]
      const y = 11.9 + Math.round(height * t + (i > 4 ? Math.sin(t * 3.86) * 4 : 0))
      const x = px + Math.round(Math.cos(a) * d * t + (plantSway * (y - 11.9)) / plantHeight)
      const z = pz + Math.round(Math.sin(a) * d * t)

      b(x, y, z, w, 2.8, w, n < 2 ? 'pine' : n > 5 ? (i % 2 ? 'leaf' : 'green') : i % 2 ? 'green' : 'jade')
    }
  }

  group('Mug', DeskRole.Mug)
  const mx = 35
  const mz = 6

  b(mx, 1, mz, 9, 2, 9, 'purple')
  brick(mx, 5.2, mz, 10, 9, 10, 1, 'lilac')
  b(mx, 9.8, mz, 10.15, 1, 10.15, 'milk')
  b(mx, 10.35, mz, 8.3, 0.25, 8.3, 'coffee')
  b(mx + 6, 8, mz, 4.9, 1.9, 3, 'lilac')
  b(mx + 8, 5.7, mz, 2, 5.3, 3, 'lilac')
  b(mx + 6, 3.3, mz, 5, 1.9, 3, 'purple')
  paint(mugSign, mx, 5.4, mz + 5.1, 0.7, 'milk')

  for (const [column, rise] of steam.entries()) {
    if (rise === null) continue
    const size = rise < 5 ? 1.4 : 1

    b(mx + steamColumns[column] + (rise >> 1) % 2, 11.5 + rise, mz, size, size, size, rise < 3 ? 'white' : 'foam')
  }

  group('Cat', DeskRole.Cat)
  const { fur, light, stripe, paw } = catColors

  b(-0.5, 40.92, 9, 28, 0.32, 11, 'beige')
  brick(3.5, 44.9, 7, 20.5, 7.9, 11.6, 1.45, fur)
  brick(4, 47.5, 6, 15, 4, 9.8, 1.24, light)

  for (const x of [1, 5, 9]) {
    b(x, 49.57, 6, 1.77, 0.35, 7, stripe)
    b(x, 48.65, 11, 1.77, 1.9, 0.35, stripe)
  }

  brick(-8.2, 46.6, 11.5, 14.7, 10.4, 9.2, 1.25, light)
  b(-8.2, 44, 16.35, 11.9, 3.4, 0.73, paw)
  b(-8.2, 46, 16.24, 4, 2.5, 0.6, paw)

  for (const i of [-1, 1]) {
    const xx = -8.2 + i * 5.25

    b(xx, 51.58, 11, 4.4, 4.25, 4.5, fur)
    b(xx + i * 0.68, 54.1, 11, 2.9, 1.45, 4.5, fur)
    b(xx, 51.8, 13.4, 2, 2, 0.32, 'gum')
    const eye = -8.2 + 3.99 * i

    if (cat === 'awake') {
      b(eye, 47.3, 16.29, 2.1, 2.7, 0.44, 'ink')
      b(eye - 0.35, 47.95, 16.55, 0.8, 0.8, 0.2, 'white')
    } else if (cat === 'smile') {
      for (const side of [-1, 1]) b(eye + side * 1.05, 46.75, 16.29, 1.05, 1.01, 0.44, 'ink')
      b(eye, 47.6, 16.29, 1.2, 1.01, 0.44, 'ink')
      b(-8.2 + 1.75 * i, 44.6, 16.88, 0.8, 0.8, 0.46, 'coffee')
    } else b(eye, 46.88, 16.29, 2.8, 1.01, 0.44, 'ink')
    b(-8.2 + 5.5 * i, 45.55, 16.45, 1.65, 0.83, 0.56, 'gum')
    b(-8.2 + 0.8 * i, 44.1, 16.88, 1.13, 0.77, 0.46, 'coffee')
    b(-8.2 + 7.13 * i, 44.74, 16.32, 2.72, 0.44, 0.58, 'cream')
  }

  for (const i of [-1, 0, 1]) {
    b(-8.2 + i * 2.78, 50, 16.14, 1.36, i ? 2.16 : 3.72, 0.35, stripe)
    b(-8.2 + i * 2.78, 51.88, 12.4, 1.36, 0.27, 5, stripe)
  }

  b(-8.2, 45.15, 16.94, 1.34, 0.9, 0.42, 'coffee')
  for (const x of [-12.65, -4.41, 3]) brick(x, 41.7, 15.45, 4, 3.3, 5, 0.64, paw)

  for (let i = 0; i < 13; i++) {
    const f = Math.sin(time / 620) * Math.max(0, i - 7) * 0.29
    const x = 11.5 + Math.min(i, 4) * 2 + Math.min(3, Math.max(0, i - 7)) * 0.83 + f
    const y = 45.35 - Math.max(0, i - 3) * 1.47
    const z = 8.5 + Math.min(i, 6) * 1.35

    b(x, y, z, 3.95, 3.67, 3.5, i >= 11 ? paw : i % 4 < 2 ? stripe : fur)
  }

  for (const m of meshes) if (m.part === 'Keyboard') m.z += 4
  return meshes
}

// Centimetres across the canvas at zoom 1.
export const deskSceneWidth = 109

// `yaw` and `pitch` in radians; `dx` and `dy` in scene centimetres, right and down.
export type DeskCamera = {
  readonly yaw: number
  readonly pitch: number
  readonly zoom: number
  readonly dx: number
  readonly dy: number
}

// The view the hero's desk rests at; the share image keeps its pitch and turns the desk to the front.
export const deskHomeCamera: DeskCamera = { yaw: 0.46, pitch: 0.405, zoom: 1, dx: 0, dy: 0 }

export type DeskPose = {
  readonly camera: DeskCamera
  readonly canvas: { readonly width: number; readonly height: number }
  readonly rect: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

// [centre x, centre z, half-width, half-depth] in centimetres.
export const contactShadows = [[2, 0, 29, 25], [-1, 33, 26, 12], [27, 27, 6.6, 8], [-33, 3, 11, 10], [35, 6, 9, 8]] as const

export const deskProjection = (W: number, H: number, { yaw, pitch, zoom, dx, dy }: DeskCamera) => {
  return orthographic(W, H, yaw, pitch, zoom, dy, dx).project
}

const orthographic = (W: number, H: number, yaw: number, pitch: number, zoom: number, dy: number, dx: number) => {
  const s = (W / deskSceneWidth) * zoom
  const a = Math.sin(yaw)
  const c = Math.cos(yaw)
  const q = Math.sin(pitch)
  const p = Math.cos(pitch)

  const project = (x: number, y: number, z: number): [number, number, number] => {
    const u = x * a + (z - 6) * c

    return [W * 0.5 + (x * c - (z - 6) * a + dx) * s, H * 0.455 + ((25 - y) * p + u * q + dy) * s, u * p + y * q]
  }

  return { s, a, c, q, project }
}

export const paintDesk = (objects: DeskBox[], W: number, H: number, yaw: number, pitch: number, zoom = 1, dy = 0, dx = 0): DeskFrame => {
  const count = W * H
  const zs = new Float32Array(count).fill(-1000)
  const ids = new Uint8Array(count)
  const faceIds = new Uint8Array(count)
  const out = new Uint32Array(count)
  const data = new Uint32Array(count)
  const { s, a, c, q, project } = orthographic(W, H, yaw, pitch, zoom, dy, dx)

  // Packed as ABGR: the little-endian order of ImageData's RGBA.
  const tint = (v: string, f: number) => {
    const n = parseInt(v, 16)
    const r = n >> 16
    const g = (n >> 8) & 255
    const bl = n & 255

    return (
      (255 << 24) |
      (Math.min(255, bl * f + Math.max(0, 1 - f) * 49) << 16) |
      (Math.min(255, g * f + Math.max(0, 1 - f) * 20) << 8) |
      Math.min(255, r * f + Math.max(0, 1 - f) * 24)
    )
  }

  const quad = (A: Vec3, B: Vec3, C: Vec3, color: number, role: number, face: number) => {
    const dx = B[0] - A[0], dy2 = B[1] - A[1], dz = B[2] - A[2]
    const ex = C[0] - A[0], ey = C[1] - A[1], ez = C[2] - A[2]
    const det = dx * ey - dy2 * ex

    if (Math.abs(det) < 0.001) return
    const x0 = Math.max(0, Math.ceil(A[0] + Math.min(0, dx) + Math.min(0, ex)))
    const x1 = Math.min(W - 1, Math.floor(A[0] + Math.max(0, dx) + Math.max(0, ex)))
    const y0 = Math.max(0, Math.ceil(A[1] + Math.min(0, dy2) + Math.min(0, ey)))
    const y1 = Math.min(H - 1, Math.floor(A[1] + Math.max(0, dy2) + Math.max(0, ey)))

    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const mx = x - A[0], my = y - A[1]
        const u = (mx * ey - my * ex) / det
        const v = (my * dx - mx * dy2) / det

        if (u < -0.00001 || v < -0.00001 || u > 1.00001 || v > 1.00001) continue
        const z = A[2] + u * dz + v * ez
        const j = x + y * W

        if (z > zs[j] - 0.0001) {
          zs[j] = z
          out[j] = color
          ids[j] = role
          faceIds[j] = face
        }
      }
  }

  for (const o of objects) {
    const { x, y, z, w, h, d, c: col, role } = o
    const x1 = x + ((a < 0 ? -1 : 1) * w) / 2, x0 = 2 * x - x1
    const y1 = y + h / 2, y0 = y - h / 2
    const z1 = z + ((c < 0 ? -1 : 1) * d) / 2, z0 = 2 * z - z1
    const A = project(x1, y1, z1), B = project(x0, y1, z1), C = project(x1, y0, z1), D = project(x1, y1, z0)

    quad(A, B, C, tint(col, o.opts ? 1 : 0.98), role, 1)
    quad(A, B, D, tint(col, 1.095), role, 2)
    quad(A, C, D, tint(col, a < 0 ? 0.85 : 0.73), role, 3)
  }

  const edge = tint('292337', 1)

  for (const [x, z, r, d] of contactShadows) {
    const [cx, cy] = project(x, 0, z)

    for (let i = 0; i < count; i++) {
      const u = ((i % W) - cx) / s
      const v = (((i / W) | 0) - cy) / (s * q)
      const radius = Math.pow((u * c + v * a) / r, 2) + Math.pow((v * c - u * a) / d, 2)

      if (radius < 1.16) data[i] = Math.max(data[i], (((radius < 0.7 ? 61 : radius < 1 ? 34 : 14) * 16777216 + 0x583854) >>> 0))
    }
  }

  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = x + y * W
      const z = zs[i]
      const around = [i - 1, i + 1, i - W, i + W]

      if (!ids[i]) {
        if (around.some((j) => ids[j])) data[i] = edge
        continue
      }

      let dark = 0

      for (const j of around) {
        const dd = zs[j] - z

        if (dd > 2.78 || (ids[j] !== ids[i] && dd > 1.44)) dark = 2
        else if (dd > 1.11 || (faceIds[j] !== faceIds[i] && dd > 0.65)) dark = Math.max(dark, 1)
      }

      let v = out[i]

      if (dark === 2) v = edge
      else if (dark === 1) v = 0xff000000 | (((v & 0xfefefe) >>> 1) + 0x241322)
      data[i] = v
    }

  return { pixels: new Uint8ClampedArray(data.buffer), ids, project }
}
