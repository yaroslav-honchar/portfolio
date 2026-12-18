import { atRest, holdSwing, isAtRest, pushSwing, releaseSwing, stepSwing, type Swing } from './bulbSwing'

export const clickSlop = { touch: 10, other: 5 } as const

const releaseSampleMs = 100

type Press = {
  pointer: number
  x: number
  y: number
  startAngle: number
  isDragging: boolean
  samples: { angle: number; time: number }[]
}

export class BulbMotion {
  readonly #paint: (angle: number) => void
  #swing: Swing = atRest
  #frame = 0
  #lastTime = -1
  #press: Press | null = null
  #isClickSkipped = false
  #isReduced = false

  constructor(paint: (angle: number) => void) {
    this.#paint = paint
  }

  push = (direction: 1 | -1) => {
    if (this.#isReduced || this.#press?.isDragging) return
    this.#swing = pushSwing(this.#swing, direction)
    this.#run()
  }

  press = (pointer: number, x: number, y: number) => {
    if (this.#press) return
    this.#press = { pointer, x, y, startAngle: this.#swing.angle, isDragging: false, samples: [] }
    this.#isClickSkipped = false
  }

  move = (pointer: number, x: number, y: number, time: number, isTouch: boolean, reach: number) => {
    const press = this.#press

    if (!press || press.pointer !== pointer) return
    const dx = x - press.x
    const dy = y - press.y

    if (!press.isDragging) {
      if (Math.hypot(dx, dy) < clickSlop[isTouch ? 'touch' : 'other']) return
      this.#isClickSkipped = true
      if (Math.abs(dx) < Math.abs(dy)) return
      press.isDragging = true
      this.#halt()
    }

    if (this.#isReduced) return
    this.#swing = holdSwing(press.startAngle + dx / reach)
    press.samples = [...press.samples.slice(-1), { angle: this.#swing.angle, time }]
    this.#paint(this.#swing.angle)
  }

  release = (pointer?: number) => {
    const ended = this.#press

    if (!ended || (pointer !== undefined && ended.pointer !== pointer)) return
    this.#press = null
    if (!ended.isDragging || this.#isReduced) return
    const [before, last] = ended.samples
    const gap = before && last ? last.time - before.time : 0
    const velocity = gap > 0 && gap < releaseSampleMs ? ((last.angle - before.angle) * 1000) / gap : 0

    this.#swing = releaseSwing(this.#swing.angle, velocity)
    this.#run()
  }

  // `detail` is 0 for a keyboard click.
  isSwitchClick = (detail: number) => {
    if (detail > 0 && this.#isClickSkipped) {
      this.#isClickSkipped = false
      return false
    }

    return true
  }

  setReducedMotion = (isReduced: boolean) => {
    this.#isReduced = isReduced
    if (!isReduced) return
    this.#halt()

    if (this.#swing !== atRest) {
      this.#swing = atRest
      this.#paint(0)
    }
  }

  swing = (): Swing => this.#swing

  dispose = () => this.#halt()

  #tick = (now: number) => {
    this.#frame = 0
    if (this.#press?.isDragging) return
    const seconds = this.#lastTime < 0 ? 0 : (now - this.#lastTime) / 1000

    this.#lastTime = now
    this.#swing = stepSwing(this.#swing, seconds)
    this.#paint(this.#swing.angle)
    if (!isAtRest(this.#swing)) this.#frame = requestAnimationFrame(this.#tick)
  }

  #run = () => {
    if (this.#frame) return
    this.#lastTime = -1
    this.#frame = requestAnimationFrame(this.#tick)
  }

  #halt = () => {
    if (this.#frame) cancelAnimationFrame(this.#frame)
    this.#frame = 0
  }
}
