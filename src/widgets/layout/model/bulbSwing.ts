// Radians from hanging straight down, positive to the right; radians per second.
export type Swing = {
  readonly angle: number
  readonly velocity: number
}

// A settled swing is this very object: it is compared by identity.
export const atRest: Swing = Object.freeze({ angle: 0, velocity: 0 })

const naturalPeriod = 1.15
const naturalFrequency = (2 * Math.PI) / naturalPeriod

export const swingRules = {
  maxAngle: Math.PI / 6,
  naturalPeriod,
  damping: 2.2,
  pushSpeed: 2.8,
  restSize: 0.012,
  maxStep: 1 / 240,
  // Seconds: the long frame after a hidden tab moves the bulb no further.
  maxElapsed: 0.1,
} as const

const { maxAngle, damping, pushSpeed, restSize, maxStep, maxElapsed } = swingRules
const stiffness = naturalFrequency ** 2
const maxEnergy = stiffness * (1 - Math.cos(maxAngle))

export const pushSwing = (swing: Swing, direction: 1 | -1): Swing => {
  const along = Math.abs(swing.velocity) > 0.05 ? Math.sign(swing.velocity) : direction

  return capped(swing.angle, swing.velocity + along * pushSpeed)
}

export const holdSwing = (angle: number): Swing => {
  return { angle: clampAngle(angle), velocity: 0 }
}

export const releaseSwing = (angle: number, velocity: number): Swing => {
  return capped(clampAngle(angle), Number.isFinite(velocity) ? velocity : 0)
}

export const stepSwing = (swing: Swing, elapsed: number): Swing => {
  if (swing === atRest) return atRest
  let { angle, velocity } = swing
  let left = Math.min(Math.max(elapsed, 0), maxElapsed)

  while (left > 0) {
    const step = Math.min(maxStep, left)

    velocity += (-stiffness * Math.sin(angle) - damping * velocity) * step
    angle += velocity * step

    if (Math.abs(angle) > maxAngle) {
      angle = Math.sign(angle) * maxAngle
      velocity = 0
    }

    left -= step
  }

  return swingSize(angle, velocity) < restSize ? atRest : { angle, velocity }
}

export const isAtRest = (swing: Swing) => swing === atRest || (swing.angle === 0 && swing.velocity === 0)

const swingSize = (angle: number, velocity: number) => {
  return Math.acos(Math.max(-1, 1 - energy(angle, velocity) / stiffness))
}

const energy = (angle: number, velocity: number) => {
  return velocity ** 2 / 2 + stiffness * (1 - Math.cos(angle))
}

const capped = (angle: number, velocity: number): Swing => {
  if (energy(angle, velocity) <= maxEnergy) return { angle, velocity }
  const room = Math.max(0, 2 * (maxEnergy - stiffness * (1 - Math.cos(angle))))

  return { angle, velocity: Math.sign(velocity) * Math.sqrt(room) }
}

const clampAngle = (angle: number) => (Number.isFinite(angle) ? Math.max(-maxAngle, Math.min(maxAngle, angle)) : 0)
