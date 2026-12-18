// Part of the first page load: import the game only as types.
import {
  buildDesk,
  deskProjection,
  deskSceneWidth,
  monitorBounds,
  monitorChin,
  monitorGlass,
  paintDesk,
  palette as desk,
  type CatPose,
  type DeskCamera,
} from '@/lib/pixel/desk'

import type { FieldFit, Palette } from '../field/draw'

export type Viewport = {
  readonly width: number
  readonly height: number
  readonly devicePixelRatio: number
}

export type SafeArea = {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
}

export type Pointers = {
  readonly hasFine: boolean
  readonly hasCoarse: boolean
}

export type GameScreen = {
  readonly safeArea: SafeArea
  readonly pointers: Pointers
} & Viewport

// The light theme's `--bg`, `--ink`, `--secondary` and `--pad` of globals.css, in both themes.
export const screenPalette: Palette = {
  background: '#fff9ed',
  ink: '#272437',
  muted: '#534e5e',
  panel: '#fffef5',
}

const hex = (value: string) => {
  return `#${value}`
}

export const monitorStyle = {
  '--screen': screenPalette.background,
  '--screen-ink': screenPalette.ink,
  '--screen-muted': screenPalette.muted,
  '--screen-panel': screenPalette.panel,
  '--case': hex(desk.beige),
  '--case-light': hex(desk.milk),
  '--case-shade': hex(desk.shade),
  '--case-ink': hex(desk.ink),
  '--desk-wood': hex(desk.coffee),
  '--desk-grain': hex(desk.rim),
  '--desk-edge-light': hex(desk.shade),
  '--desk-under': hex(desk.ink),
} as const

// Makes the glass 290 to 291 pixels wide: the field's 288 and a lit pixel each side.
export const deskPixelsPerCm = 9.21

// Any turn or tilt, and the glass is no longer an upright rectangle.
export const zoomedPose = { yaw: 0, pitch: 0 } as const

// CSS px, like the sizes down to `phoneEdgeGap`, except `fieldSize`.
const margin = 4
const stackOnGlassMin = { width: 560, height: 300 } as const
const stackGap = 8

// `fieldPixels` of draw.ts: importing it would bring the game into the first load.
export const fieldSize = { width: 288, height: 94 } as const

export const phoneMaxShortSide = 600
export const backArrowSize = 44
export const phoneKeyRoom = 64
const portraitKeyMax = { width: 168, height: 112 } as const
const landscapeKeyMax = 112
const phoneEdgeGap = 4
const frontEdgeRows = 8
const undersideRows = 6
// [share of the width, share of the height, length in desk pixels]
const grainStreaks = [
  [0.06, 0.16, 14],
  [0.52, 0.08, 22],
  [0.3, 0.38, 10],
  [0.74, 0.5, 18],
  [0.1, 0.7, 20],
  [0.6, 0.86, 12],
  [0.84, 0.24, 9],
  [0.38, 0.64, 16],
] as const

export type CssRect = {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

export type DeskSurface = {
  readonly rect: CssRect
  readonly tabletop: CssRect
  readonly grain: readonly CssRect[]
  readonly frontEdge: CssRect
  readonly underside: CssRect
}

export type PhoneLayout = {
  readonly orientation: 'portrait' | 'landscape'
  readonly back: CssRect
  readonly desk: DeskSurface | null
  readonly keys: { readonly duck: CssRect; readonly jump: CssRect }
}

export type ZoomedView = {
  // CSS px per desk pixel; times `devicePixelRatio` it must be whole.
  readonly scale: number
  readonly deviceScale: number
  readonly canvas: { readonly width: number; readonly height: number }
  readonly camera: DeskCamera
  readonly monitor: CssRect
  readonly glass: CssRect
  readonly glassPixels: PixelBox
  readonly chin: CssRect
  readonly stack: CssRect
  readonly isStackOnGlass: boolean
  readonly phone: PhoneLayout | null
}

export const zoomedView = ({ width, height, devicePixelRatio }: Viewport): ZoomedView => {
  const probe = monitorProbe()
  const monitorWidth = probe.width * deskPixelsPerCm
  const monitorHeight = probe.height * deskPixelsPerCm
  const cssScale = Math.max(1, Math.floor(Math.min((width - 2 * margin) / monitorWidth, (height - 2 * margin) / monitorHeight) + 1e-9))
  const deviceScale = Math.max(1, Math.floor(cssScale * devicePixelRatio + 1e-9))
  const scale = deviceScale / devicePixelRatio

  const glassHeight = monitorGlass.h * Math.cos(zoomedPose.pitch) * deskPixelsPerCm * scale
  const isStackOnGlass = monitorGlass.w * deskPixelsPerCm * scale >= stackOnGlassMin.width && glassHeight >= stackOnGlassMin.height
  const monitorTop = isStackOnGlass ? (height / scale - monitorHeight) / 2 : margin / scale
  const frame = frameMonitor({ width, height }, scale, monitorTop)
  const stackTop = frame.monitor.top + frame.monitor.height + stackGap

  return {
    scale,
    deviceScale,
    ...frame,
    stack: isStackOnGlass ? frame.glass : { left: stackGap, top: stackTop, width: width - 2 * stackGap, height: Math.max(0, height - stackTop - stackGap) },
    isStackOnGlass,
    phone: null,
  }
}

export const gameView = (screen: GameScreen): ZoomedView => {
  return isPhone(screen) ? phoneView(screen) : zoomedView(screen)
}

export const isPhone = ({ width, height, pointers }: Pick<GameScreen, 'width' | 'height' | 'pointers'>): boolean => {
  return pointers.hasCoarse && !pointers.hasFine && Math.min(width, height) <= phoneMaxShortSide
}

export const phoneView = ({ width, height, devicePixelRatio, safeArea }: GameScreen): ZoomedView => {
  const isPortrait = height >= width
  const sideInset = Math.max(safeArea.left, safeArea.right)
  const safe = { left: safeArea.left, top: safeArea.top, width: width - safeArea.left - safeArea.right, height: height - safeArea.top - safeArea.bottom }
  const safeBottom = safe.top + safe.height
  const glassMaxPixels = Math.floor(monitorGlass.w * deskPixelsPerCm) + 1
  const byWidth = Math.max(1, Math.floor(((width - 2 * (sideInset + (isPortrait ? 0 : phoneKeyRoom))) * devicePixelRatio) / glassMaxPixels + 1e-9))
  const deviceScale = isPortrait ? byWidth : landscapeScale(byWidth, safe, devicePixelRatio)
  const scale = deviceScale / devicePixelRatio
  const monitorTop = isPortrait ? safe.top / scale : landscapeGlassRow(safe, scale) - 0.5 - glassBelowMonitorTop
  const frame = frameMonitor({ width, height }, scale, monitorTop)
  const back = { left: safe.left + phoneEdgeGap, top: safe.top + phoneEdgeGap, width: backArrowSize, height: backArrowSize }
  const view = { scale, deviceScale, ...frame }

  if (isPortrait) {
    const stackTop = Math.max(frame.monitor.top + frame.monitor.height, frame.chin.top + frame.chin.height) + phoneEdgeGap
    const stack = { left: safe.left + phoneEdgeGap, top: stackTop, width: safe.width - 2 * phoneEdgeGap, height: Math.max(0, safeBottom - phoneEdgeGap - stackTop) }
    // The first row under the model's lowest pixels and their outline.
    const floor = deskProjection(frame.canvas.width, frame.canvas.height, frame.camera)(0, 0, 0)[1]
    const desk = deskSurface({ width, height }, Math.floor(floor + 1e-6) + 2, scale)
    const roomTop = Math.max(desk.tabletop.top, safe.top) + phoneEdgeGap
    const roomBottom = Math.min(safeBottom, desk.frontEdge.top) - phoneEdgeGap
    const room = { left: safe.left + phoneEdgeGap, top: roomTop, width: safe.width - 2 * phoneEdgeGap, height: Math.max(0, roomBottom - roomTop) }
    const half = room.width / 2
    const size = { width: Math.min(half - 2 * phoneEdgeGap, portraitKeyMax.width), height: Math.min(room.height, portraitKeyMax.height) }

    return {
      ...view,
      stack,
      isStackOnGlass: false,
      phone: {
        orientation: 'portrait',
        back,
        desk,
        keys: { duck: keyIn({ ...room, width: half }, size, scale), jump: keyIn({ ...room, left: room.left + half, width: half }, size, scale) },
      },
    }
  }

  const roomTop = Math.max(height / 2, safe.top)
  const roomHeight = Math.max(0, safeBottom - phoneEdgeGap - roomTop)
  const leftRoom = { left: safe.left + phoneEdgeGap, top: roomTop, width: Math.max(0, frame.glass.left - phoneEdgeGap - safe.left - phoneEdgeGap), height: roomHeight }
  const rightEdge = safe.left + safe.width - phoneEdgeGap
  const rightLeft = frame.glass.left + frame.glass.width + phoneEdgeGap
  const rightRoom = { left: rightLeft, top: roomTop, width: Math.max(0, rightEdge - rightLeft), height: roomHeight }
  const side = Math.min(leftRoom.width, rightRoom.width, roomHeight, landscapeKeyMax)
  const size = { width: side, height: side }
  const stackTop = Math.max(frame.glass.top, safe.top)
  const stackBottom = Math.min(frame.glass.top + frame.glass.height, safeBottom)

  return {
    ...view,
    stack: { left: frame.glass.left, top: stackTop, width: frame.glass.width, height: Math.max(0, stackBottom - stackTop) },
    isStackOnGlass: true,
    phone: { orientation: 'landscape', back, desk: null, keys: { duck: keyIn(leftRoom, size, scale), jump: keyIn(rightRoom, size, scale) } },
  }
}

export const placeField = (view: Pick<ZoomedView, 'scale' | 'deviceScale' | 'glassPixels'>, size: { readonly width: number; readonly height: number }): { offset: CssRect; fit: FieldFit } => {
  const glass = view.glassPixels
  const left = Math.floor((glass.right - glass.left - size.width) / 2)
  const top = Math.floor((glass.bottom - glass.top - size.height) / 2)
  const cssWidth = size.width * view.scale
  const cssHeight = size.height * view.scale

  return {
    offset: { left: left * view.scale, top: top * view.scale, width: cssWidth, height: cssHeight },
    fit: { scale: view.deviceScale, width: size.width * view.deviceScale, height: size.height * view.deviceScale, cssWidth, cssHeight },
  }
}

export const paintZoomedDesk = (camera: DeskCamera, width: number, height: number, cat: CatPose): Uint8ClampedArray<ArrayBuffer> => {
  return paintDesk(buildDesk(cat, { screen: screenPalette.background.slice(1) }), width, height, camera.yaw, camera.pitch, camera.zoom, camera.dy, camera.dx).pixels
}

const frameMonitor = ({ width, height }: { width: number; height: number }, scale: number, monitorTop: number) => {
  const probe = monitorProbe()
  const canvas = { width: Math.ceil(width / scale), height: Math.ceil(height / scale) }
  const zoom = (deskPixelsPerCm * deskSceneWidth) / canvas.width
  const dy = (monitorTop - canvas.height * 0.455) / deskPixelsPerCm - probe.top
  const camera: DeskCamera = { ...zoomedPose, zoom, dx: 0, dy }

  const project = deskProjection(canvas.width, canvas.height, camera)
  const css = (box: PixelBox): CssRect => ({ left: box.left * scale, top: box.top * scale, width: (box.right - box.left) * scale, height: (box.bottom - box.top) * scale })

  const glass = coveredPixels(project, monitorGlass.x - monitorGlass.w / 2, monitorGlass.x + monitorGlass.w / 2, monitorGlass.y + monitorGlass.h / 2, monitorGlass.y - monitorGlass.h / 2, monitorGlass.z + monitorGlass.d / 2)
  const monitor = coveredPixels(project, monitorBounds.left, monitorBounds.right, monitorBounds.top, monitorBounds.bottom, monitorBounds.front)
  const chin = coveredPixels(project, monitorChin.left, monitorChin.right, monitorChin.top, monitorChin.bottom, monitorChin.z)

  return { canvas, camera, monitor: css(monitor), glass: css(glass), glassPixels: glass, chin: css(chin) }
}

// Desk pixels.
const glassBelowMonitorTop = (monitorBounds.top - monitorGlass.y - monitorGlass.h / 2) * deskPixelsPerCm

// The rasterizer fills a pixel when its corner lies inside.
const coveredPixels = (project: Projection, left: number, right: number, top: number, bottom: number, z: number): PixelBox => {
  const [x0, y0] = project(left, top, z)
  const [x1, y1] = project(right, bottom, z)

  return { left: Math.ceil(x0), top: Math.ceil(y0), right: Math.floor(x1) + 1, bottom: Math.floor(y1) + 1 }
}

const monitorProbe = () => {
  const project = deskProjection(deskSceneWidth, 0, { ...zoomedPose, zoom: 1, dx: 0, dy: 0 })
  const { left, right, top, bottom, back, front } = monitorBounds
  const corners = [left, right].flatMap((x) => [top, bottom].flatMap((y) => [back, front].map((z) => project(x, y, z))))
  const xs = corners.map(([x]) => x)
  const ys = corners.map(([, y]) => y)

  return { width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), top: Math.min(...ys) }
}

// Measured with the glass starting exactly on a row, as the landscape view places it.
const glassToChinRows = (() => {
  const frame = frameMonitor({ width: 1, height: 1 }, 1, -0.5 - glassBelowMonitorTop)

  return frame.chin.top + frame.chin.height - frame.glass.top
})()

const landscapeGlassRows = (safe: CssRect, scale: number) => {
  return { first: Math.ceil(safe.top / scale - 1e-9), last: Math.floor((safe.top + safe.height) / scale + 1e-9) - glassToChinRows }
}

const landscapeScale = (byWidth: number, safe: CssRect, devicePixelRatio: number) => {
  let deviceScale = byWidth

  while (deviceScale > 1) {
    const rows = landscapeGlassRows(safe, deviceScale / devicePixelRatio)

    if (rows.last >= rows.first) break
    deviceScale--
  }

  return deviceScale
}

const landscapeGlassRow = (safe: CssRect, scale: number) => {
  const monitorHeight = monitorProbe().height * deskPixelsPerCm
  const centred = Math.round((safe.top + safe.height / 2) / scale - monitorHeight / 2 + glassBelowMonitorTop)
  const rows = landscapeGlassRows(safe, scale)

  return Math.max(rows.first, Math.min(rows.last, centred))
}

const deskSurface = ({ width, height }: { width: number; height: number }, topRow: number, scale: number): DeskSurface => {
  const edgeRow = Math.max(topRow, Math.floor(height / scale + 1e-9) - undersideRows - frontEdgeRows)
  const columns = Math.floor(width / scale + 1e-9)
  const rows = edgeRow - topRow
  const grainStreak = (column: number, row: number, length: number): CssRect => ({ left: column * scale, top: row * scale, width: length * scale, height: scale })
  const undersideTop = (edgeRow + frontEdgeRows) * scale

  return {
    rect: { left: 0, top: topRow * scale, width, height: Math.max(0, height - topRow * scale) },
    tabletop: { left: 0, top: topRow * scale, width, height: rows * scale },
    grain: rows > 0 ? grainStreaks.map(([x, y, length]) => grainStreak(Math.floor(x * columns), topRow + Math.floor(y * rows), Math.min(length, columns - Math.floor(x * columns)))) : [],
    frontEdge: { left: 0, top: edgeRow * scale, width, height: frontEdgeRows * scale },
    underside: { left: 0, top: undersideTop, width, height: Math.max(0, height - undersideTop) },
  }
}

const keyIn = (room: CssRect, size: { width: number; height: number }, scale: number): CssRect => {
  const width = Math.floor(Math.min(size.width, room.width) / scale + 1e-9) * scale
  const height = Math.floor(Math.min(size.height, room.height) / scale + 1e-9) * scale
  const left = Math.ceil((room.left + (room.width - width) / 2) / scale - 1e-9) * scale
  const top = Math.ceil((room.top + (room.height - height) / 2) / scale - 1e-9) * scale

  // Rounding up may push the key a pixel past its room.
  return {
    left: left + width > room.left + room.width + 1e-9 ? left - scale : left,
    top: top + height > room.top + room.height + 1e-9 ? top - scale : top,
    width,
    height,
  }
}

// `right` and `bottom` are exclusive.
export type PixelBox = {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

type Projection = ReturnType<typeof deskProjection>
