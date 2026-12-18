import type { DeskClock } from '../model/DeskScene'

export const browserClock: DeskClock = {
  now: () => performance.now(),
  schedule: (callback, ms) => {
    const timer = setTimeout(callback, ms)

    return () => clearTimeout(timer)
  },
  every: (callback, ms) => {
    const timer = setInterval(callback, ms)

    return () => clearInterval(timer)
  },
  nextFrame: (callback) => {
    const frame = requestAnimationFrame(() => callback())

    return () => cancelAnimationFrame(frame)
  },
}
