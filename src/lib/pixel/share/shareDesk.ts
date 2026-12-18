import { pngDataUri } from '@/utils/pngDataUri'

import { buildDesk, type DeskCamera, deskHomeCamera, DeskRole, monitorGlass, paintDesk, palette } from '../desk'

// The share image's console: dark green glass, the desk's screen green, a dark line every few rows.
export const consoleColor = { glass: '#0f2a24', text: `#${palette.mint}`, scanline: '#00000055' }

// Image px per art px of the share image's desk.
const shareDeskScale = 2

// Art px and a zoom that hold the whole front view with room around it; the desk is then cropped to its pixels.
const shareCanvas = { width: 360, height: 420 }
const shareCamera: DeskCamera = { ...deskHomeCamera, yaw: 0, zoom: 1.6 }
const hiddenRoles: number[] = [DeskRole.Plant, DeskRole.Mug, DeskRole.Cat]

export type Box = { left: number; top: number; width: number; height: number }

// The computer, keyboard and mouse seen from the front, as a PNG cropped to the desk,
// and the monitor's glass in image px from the PNG's corner.
export const shareDesk = () => {
  const { width, height } = shareCanvas
  const { yaw, pitch, zoom, dy, dx } = shareCamera
  const boxes = buildDesk('asleep', { face: 'smile', screen: consoleColor.glass.slice(1) }).filter(({ role }) => !hiddenRoles.includes(role))
  const { pixels, project } = paintDesk(boxes, width, height, yaw, pitch, zoom, dy, dx)

  // The contact shadows are fixed spots, the plant's and the mug's among them: drop every see-through pixel.
  for (let alpha = 3; alpha < pixels.length; alpha += 4) if (pixels[alpha] < 255) pixels[alpha] = 0

  const crop = opaqueBox(pixels, width, height)
  const { x, y, z, w, h, d } = monitorGlass
  const corners = [-1, 1].flatMap((side) => [-1, 1].map((end) => project(x + (side * w) / 2, y + (end * h) / 2, z + d / 2)))
  const glass = pixelBox(corners.map(([column]) => column), corners.map(([, row]) => row))

  return {
    image: pngDataUri({ pixels: cropPixels(pixels, width, crop), width: crop.width, height: crop.height }, shareDeskScale),
    width: crop.width * shareDeskScale,
    height: crop.height * shareDeskScale,
    glass: {
      left: (glass.left - crop.left) * shareDeskScale,
      top: (glass.top - crop.top) * shareDeskScale,
      width: glass.width * shareDeskScale,
      height: glass.height * shareDeskScale,
    },
  }
}

// The pixels a projected face covers: `paintDesk` fills those whose centre lies on it.
const pixelBox = (columns: number[], rows: number[]): Box => {
  const left = Math.ceil(Math.min(...columns))
  const top = Math.ceil(Math.min(...rows))

  return { left, top, width: Math.floor(Math.max(...columns)) - left + 1, height: Math.floor(Math.max(...rows)) - top + 1 }
}

const opaqueBox = (pixels: Uint8ClampedArray, width: number, height: number): Box => {
  const opaque = Array.from({ length: width * height }, (_, index) => index).filter((index) => pixels[index * 4 + 3])
  const box = pixelBox(opaque.map((index) => index % width), opaque.map((index) => Math.floor(index / width)))

  if (box.left === 0 || box.top === 0 || box.left + box.width === width || box.top + box.height === height)
    throw new Error('The desk does not fit the share canvas')
  return box
}

const cropPixels = (pixels: Uint8ClampedArray, width: number, { left, top, width: cropWidth, height }: Box) => {
  const cropped = new Uint8ClampedArray(cropWidth * height * 4)

  for (let row = 0; row < height; row++) {
    const from = ((top + row) * width + left) * 4

    cropped.set(pixels.subarray(from, from + cropWidth * 4), row * cropWidth * 4)
  }

  return cropped
}
