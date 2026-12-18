import { catPose } from '@/lib/pixel/desk'
import { currentTheme } from '@/lib/theme'

import type { FlightFrame } from './flight'

import { isBackdropAt, type PaintedDesk } from './backdrop'
import { paintZoomedDesk } from './monitor'

export type ZoomedDeskElements = {
  readonly canvas: HTMLCanvasElement
  readonly dim: HTMLElement
}

export class ZoomedDesk {
  #elements: ZoomedDeskElements | null = null
  #painted: PaintedDesk | null = null

  mount(elements: ZoomedDeskElements) {
    this.#elements = elements
  }

  paint(frame: FlightFrame) {
    if (this.#elements) this.#painted = paintFrame(this.#elements, frame)
  }

  isBackdropAt(x: number, y: number) {
    return this.#painted !== null && isBackdropAt(this.#painted, x, y)
  }
}

const paintFrame = ({ canvas, dim }: ZoomedDeskElements, frame: FlightFrame): PaintedDesk | null => {
  dim.style.opacity = String(frame.dim)
  const { width, height } = frame.canvas

  canvas.style.opacity = String(frame.opacity)
  canvas.style.visibility = width && height ? '' : 'hidden'
  if (!width || !height) return null
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const { left, top } = frame.rect

  Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${frame.rect.width}px`, height: `${frame.rect.height}px` })
  const pixels = paintZoomedDesk(frame.camera, width, height, catPose(currentTheme(), 0, true))

  canvas.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0)
  return { pixels, width, height, rect: frame.rect }
}
