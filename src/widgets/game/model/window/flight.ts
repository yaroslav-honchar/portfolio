import { buildDesk, contactShadows, deskProjection, deskSceneWidth, monitorGlass, type DeskCamera, type DeskPose } from '@/lib/pixel/desk'

import type { CssRect, Viewport, ZoomedView } from './monitor'

export const flightSeconds = 0.5

export const fadeStartScale = 0.92

// Symmetric, so a reversed flight retraces its path.
export const easeInOut = (t: number): number => {
  const x = Math.min(1, Math.max(0, t))

  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

// `x` and `y` are the glass's centre, CSS px.
export type Placement = {
  readonly yaw: number
  readonly pitch: number
  readonly x: number
  readonly y: number
  readonly cssPerCm: number
}

export type FlightEnd = {
  readonly placement: Placement
  // CSS px per canvas pixel.
  readonly resolution: number
  // A corner of the page desk's own pixel grid, CSS px.
  readonly grid: { readonly left: number; readonly top: number }
  readonly opacity: number
}

export type FlightPhase = 'closed' | 'opening' | 'open' | 'closing'

export type Flight = {
  readonly phase: FlightPhase
  readonly progress: number
  readonly end: FlightEnd | null
}

export type FlightFrame = {
  readonly canvas: { readonly width: number; readonly height: number }
  readonly rect: CssRect
  readonly camera: DeskCamera
  readonly opacity: number
  readonly dim: number
}

export const closedFlight: Flight = { phase: 'closed', progress: 0, end: null }

export const openFlight = (flight: Flight, end: FlightEnd, isInstant: boolean): Flight => {
  if (flight.phase === 'open' || flight.phase === 'opening') return flight
  if (isInstant) return { phase: 'open', progress: 1, end: null }
  return { phase: 'opening', progress: flight.progress, end: flight.phase === 'closing' ? flight.end : end }
}

export const closeFlight = (flight: Flight, end: FlightEnd, isInstant: boolean): Flight => {
  if (flight.phase === 'closed' || flight.phase === 'closing') return flight
  if (isInstant) return closedFlight
  return { phase: 'closing', progress: flight.progress, end: flight.phase === 'opening' ? flight.end : end }
}

export const stepFlight = (flight: Flight, elapsed: number): Flight => {
  const delta = Math.max(0, elapsed) / flightSeconds
  // A rounding remainder (0.3 − 3 × 0.1) must not cost a frame.
  const roundOff = 1e-9

  if (flight.phase === 'opening') {
    const progress = flight.progress + delta

    return progress >= 1 - roundOff ? { phase: 'open', progress: 1, end: null } : { ...flight, progress }
  }

  if (flight.phase === 'closing') {
    const progress = flight.progress - delta

    return progress <= roundOff ? closedFlight : { ...flight, progress }
  }

  return flight
}

export const flightEnd = (desk: DeskPose | null, view: ZoomedView, viewport: Viewport): FlightEnd => {
  if (desk && visibleShare(desk.rect, viewport) >= 0.5) {
    const resolution = desk.rect.width / desk.canvas.width

    return { placement: placementOf(desk.camera, desk.canvas, desk.rect), resolution, grid: { left: desk.rect.left, top: desk.rect.top }, opacity: 1 }
  }

  const zoomed = zoomedPlacement(view)

  return {
    placement: { ...zoomed, cssPerCm: zoomed.cssPerCm * fadeStartScale },
    resolution: view.scale * fadeStartScale,
    grid: { left: 0, top: 0 },
    opacity: 0,
  }
}

export const flightFrame = (flight: Flight, view: ZoomedView, viewport: Viewport): FlightFrame => {
  const { end } = flight

  if (!end || flight.progress >= 1) return zoomedFrame(view)
  const t = easeInOut(flight.progress)
  const from = end.placement
  const to = zoomedPlacement(view)
  const placement: Placement = {
    yaw: mix(from.yaw, to.yaw, t),
    pitch: mix(from.pitch, to.pitch, t),
    x: mix(from.x, to.x, t),
    y: mix(from.y, to.y, t),
    cssPerCm: from.cssPerCm * (to.cssPerCm / from.cssPerCm) ** t,
  }
  const resolution = end.resolution * (view.scale / end.resolution) ** t
  const grid = { left: mix(end.grid.left, 0, t), top: mix(end.grid.top, 0, t) }
  const reach = sceneReach(placement)
  const columns = gridSpan(Math.max(0, reach.left), Math.min(viewport.width, reach.right), grid.left, resolution)
  const rows = gridSpan(Math.max(0, reach.top), Math.min(viewport.height, reach.bottom), grid.top, resolution)
  const rect = { left: columns.start, top: rows.start, width: columns.count * resolution, height: rows.count * resolution }
  const canvas = { width: columns.count, height: rows.count }

  return { canvas, rect, camera: cameraFor(placement, canvas, rect), opacity: mix(end.opacity, 1, t), dim: t }
}

const zoomedFrame = (view: ZoomedView): FlightFrame => {
  const rect = { left: 0, top: 0, width: view.canvas.width * view.scale, height: view.canvas.height * view.scale }

  return { canvas: view.canvas, rect, camera: view.camera, opacity: 1, dim: 1 }
}

const anchor = [monitorGlass.x, monitorGlass.y, monitorGlass.z] as const

const zoomedPlacement = (view: ZoomedView): Placement => {
  return placementOf(view.camera, view.canvas, { left: 0, top: 0, width: view.canvas.width * view.scale, height: view.canvas.height * view.scale })
}

const placementOf = (camera: DeskCamera, canvas: { readonly width: number; readonly height: number }, rect: CssRect): Placement => {
  const resolution = rect.width / canvas.width
  const [x, y] = deskProjection(canvas.width, canvas.height, camera)(...anchor)

  return {
    yaw: camera.yaw,
    pitch: camera.pitch,
    x: rect.left + x * resolution,
    y: rect.top + y * resolution,
    cssPerCm: (resolution * canvas.width * camera.zoom) / deskSceneWidth,
  }
}

const cameraFor = (placement: Placement, canvas: { readonly width: number; readonly height: number }, rect: CssRect): DeskCamera => {
  const resolution = rect.width / canvas.width || 1
  const pixelsPerCm = placement.cssPerCm / resolution
  const centred = { yaw: placement.yaw, pitch: placement.pitch, zoom: (pixelsPerCm * deskSceneWidth) / Math.max(1, canvas.width), dx: 0, dy: 0 }
  const [x, y] = deskProjection(canvas.width, canvas.height, centred)(...anchor)

  return { ...centred, dx: ((placement.x - rect.left) / resolution - x) / pixelsPerCm, dy: ((placement.y - rect.top) / resolution - y) / pixelsPerCm }
}

const gridSpan = (from: number, to: number, origin: number, size: number) => {
  if (to <= from) return { start: from, count: 0 }
  const first = Math.floor((from - origin) / size)

  return { start: origin + first * size, count: Math.ceil((to - origin) / size) - first }
}

const sceneReach = (placement: Placement) => {
  const project = deskProjection(deskSceneWidth, 0, { yaw: placement.yaw, pitch: placement.pitch, zoom: 1, dx: 0, dy: 0 })
  const [ax, ay] = project(...anchor)
  const { min, max } = sceneBounds()
  const corners = [min[0], max[0]].flatMap((x) => [min[1], max[1]].flatMap((y) => [min[2], max[2]].map((z) => project(x, y, z))))
  const xs = corners.map(([x]) => placement.x + (x - ax) * placement.cssPerCm)
  const ys = corners.map(([, y]) => placement.y + (y - ay) * placement.cssPerCm)
  const room = 2 * placement.cssPerCm

  return { left: Math.min(...xs) - room, right: Math.max(...xs) + room, top: Math.min(...ys) - room, bottom: Math.max(...ys) + room }
}

let bounds: { min: [number, number, number]; max: [number, number, number] } | undefined

const sceneBounds = () => {
  if (bounds) return bounds
  const min: [number, number, number] = [Infinity, 0, Infinity]
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity]

  for (const { x, y, z, w, h, d } of buildDesk('asleep')) {
    for (const [axis, centre, size] of [[0, x, w], [1, y, h], [2, z, d]] as const) {
      min[axis] = Math.min(min[axis], centre - size / 2)
      max[axis] = Math.max(max[axis], centre + size / 2)
    }
  }

  for (const [x, z, r, d] of contactShadows) {
    const reach = 1.08 * Math.max(r, d)

    min[0] = Math.min(min[0], x - reach)
    max[0] = Math.max(max[0], x + reach)
    min[2] = Math.min(min[2], z - reach)
    max[2] = Math.max(max[2], z + reach)
  }

  bounds = { min, max }
  return bounds
}

const visibleShare = (rect: CssRect, { width, height }: Viewport) => {
  const area = rect.width * rect.height

  if (area <= 0) return 0
  const visibleWidth = Math.max(0, Math.min(width, rect.left + rect.width) - Math.max(0, rect.left))
  const visibleHeight = Math.max(0, Math.min(height, rect.top + rect.height) - Math.max(0, rect.top))

  return (visibleWidth * visibleHeight) / area
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t
