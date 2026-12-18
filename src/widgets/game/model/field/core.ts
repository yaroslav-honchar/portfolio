// Units: the running cat is 1 tall, y grows up from the ground at 0, time is in seconds.
// No `Math.random` or `Date`: a seed and the same inputs must replay the same Run.
import { technologies, type Technology } from './tech'

export type ObstacleKind = 'bug' | 'failing-test' | 'merge-conflict' | 'deadline'
export type CatPose = 'run' | 'jump' | 'duck'

export type Box = {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export type Obstacle = {
  readonly kind: ObstacleKind
  readonly box: Box
}

export type Logo = {
  readonly technology: Technology
  readonly box: Box
}

export type Input = {
  readonly jump: boolean
  readonly duck: boolean
}

export type Cat = {
  readonly pose: CatPose
  readonly y: number
  readonly velocity: number
  readonly holdLeft: number
  readonly wasJumpHeld: boolean
}

export type Spawner = {
  readonly random: number
  readonly nextKind: ObstacleKind
  readonly untilObstacle: number
  readonly untilLogo: number
}

export type Run = {
  readonly isOver: boolean
  readonly speed: number
  readonly distance: number
  readonly score: number
  readonly bonus: number
  readonly cat: Cat
  readonly obstacles: readonly Obstacle[]
  readonly logos: readonly Logo[]
  readonly collected: readonly Technology[]
  readonly spawner: Spawner
}

const physics = {
  gravity: 40,
  holdGravity: 12,
  jumpVelocity: 10,
  maxJumpHold: 0.3,
}

const longJump = () => {
  const { gravity, holdGravity, jumpVelocity, maxJumpHold } = physics
  const holdTime = Math.min(maxJumpHold, jumpVelocity / holdGravity)
  const holdEndVelocity = jumpVelocity - holdGravity * holdTime
  const height = jumpVelocity * holdTime - (holdGravity * holdTime ** 2) / 2 + holdEndVelocity ** 2 / (2 * gravity)

  return { height, airTime: holdTime + holdEndVelocity / gravity + Math.sqrt((2 * height) / gravity) }
}

const highestJump = longJump()

export const rules = {
  ...physics,
  fieldWidth: 24,
  fieldHeight: 4.5,
  catX: 2,
  catWidth: 1,
  catHeight: 1,
  duckHeight: 0.55,
  startSpeed: 9,
  maxSpeed: 18,
  acceleration: 0.15,
  bugExtraSpeed: 3,
  // Seconds: a conflict is as wide as the ground covered in them, minus the cat.
  conflictPassTime: 0.5,
  allKindsFromDistance: 300,
  firstObstacleAfter: 12,
  reactionTime: 0.3,
  gapSpread: 0.6,
  logoChance: 0.5,
  // Times `pixelsPerUnit` it must be `logoPixels`, so the art is the hit box.
  logoSize: 4 / 3,
  // Bottom edges: reached by running and by a jump.
  logoRows: [0.1, 1.5],
  logoBonus: 50,
  scorePerUnit: 1,
  // A longer slice would let things pass through the cat.
  maxStep: 1 / 120,
  maxElapsed: 0.25,
  maxJumpHeight: highestJump.height,
  longJumpAirTime: highestJump.airTime,
} as const

const earlyKinds: readonly ObstacleKind[] = ['bug', 'failing-test']
const allKinds: readonly ObstacleKind[] = ['bug', 'failing-test', 'merge-conflict', 'deadline']
const deadlineBottom = 0.7

export const createRun = (seed: number): Run => {
  const [value, random] = nextRandom(seed >>> 0)

  return {
    isOver: false,
    speed: rules.startSpeed,
    distance: 0,
    score: 0,
    bonus: 0,
    cat: { pose: 'run', y: 0, velocity: 0, holdLeft: 0, wasJumpHeld: false },
    obstacles: [],
    logos: [],
    collected: [],
    spawner: { random, nextKind: pickKind(value, 0), untilObstacle: rules.firstObstacleAfter, untilLogo: Infinity },
  }
}

export const stepRun = (run: Run, input: Input, elapsed: number): Run => {
  if (run.isOver || !(elapsed > 0)) return run
  const seconds = Math.min(elapsed, rules.maxElapsed)
  const slices = Math.ceil(seconds / rules.maxStep)
  let next = run

  for (let i = 0; i < slices && !next.isOver; i++) next = advance(next, input, seconds / slices)
  return next
}

export const catBox = (run: Run): Box => {
  return {
    x: rules.catX,
    y: run.cat.y,
    width: rules.catWidth,
    height: run.cat.pose === 'duck' ? rules.duckHeight : rules.catHeight,
  }
}

export const hitObstacle = (run: Run): Obstacle | undefined => {
  const hitBox = catBox(run)

  return run.obstacles.find((o) => overlaps(o.box, hitBox))
}

export const obstacleBox = (kind: ObstacleKind, x: number, speed: number): Box => {
  switch (kind) {
    case 'bug':
      return { x, y: 0, width: 0.9, height: 0.6 }
    case 'failing-test':
      return { x, y: 0, width: 0.7, height: 1.3 }
    case 'merge-conflict':
      return { x, y: 0, width: rules.conflictPassTime * speed - rules.catWidth, height: 0.8 }
    case 'deadline':
      // Higher than any jump: only a duck passes under.
      return { x, y: deadlineBottom, width: 1.2, height: rules.fieldHeight - deadlineBottom }
  }
}

const advance = (run: Run, input: Input, seconds: number): Run => {
  const speed = Math.min(rules.maxSpeed, run.speed + rules.acceleration * seconds)
  const ground = speed * seconds
  const cat = moveCat(run.cat, input, seconds)
  const moved = {
    obstacles: run.obstacles
      .map((o) => ({ ...o, box: shift(o.box, ground + (o.kind === 'bug' ? rules.bugExtraSpeed * seconds : 0)) }))
      .filter((o) => isOnField(o.box)),
    logos: run.logos.map((l) => ({ ...l, box: shift(l.box, ground) })).filter((l) => isOnField(l.box)),
  }
  const { spawner, obstacles, logos } = spawn(run.spawner, moved, ground, speed, run.distance)
  const distance = run.distance + ground
  const moving = { ...run, speed, distance, cat, obstacles, spawner }

  if (hitObstacle(moving)) return { ...moving, logos, isOver: true, score: scoreOf(distance, run.bonus) }

  const hitBox = catBox(moving)
  const picked = logos.filter((l) => overlaps(l.box, hitBox))
  const bonus = run.bonus + picked.length * rules.logoBonus
  const collected = picked.reduce<readonly Technology[]>(
    (list, { technology }) => (list.includes(technology) ? list : [...list, technology]),
    run.collected,
  )

  return {
    ...moving,
    logos: picked.length ? logos.filter((l) => !picked.includes(l)) : logos,
    bonus,
    collected,
    score: scoreOf(distance, bonus),
  }
}

const moveCat = (cat: Cat, input: Input, seconds: number): Cat => {
  const isStartingJump = cat.pose !== 'jump' && input.jump && !cat.wasJumpHeld

  if (cat.pose !== 'jump' && !isStartingJump) return { ...cat, pose: input.duck ? 'duck' : 'run', wasJumpHeld: input.jump }

  const velocity0 = isStartingJump ? rules.jumpVelocity : cat.velocity
  const holdLeft0 = isStartingJump ? rules.maxJumpHold : cat.holdLeft
  const isHolding = input.jump && velocity0 > 0
  const heldSeconds = isHolding ? Math.min(seconds, holdLeft0) : 0
  const velocity = velocity0 - rules.holdGravity * heldSeconds - rules.gravity * (seconds - heldSeconds)
  const y = cat.y + velocity * seconds

  return y > 0
    ? { pose: 'jump', y, velocity, holdLeft: isHolding ? holdLeft0 - heldSeconds : 0, wasJumpHeld: input.jump }
    : { pose: input.duck ? 'duck' : 'run', y: 0, velocity: 0, holdLeft: 0, wasJumpHeld: input.jump }
}

// No logo in front of a bug: the bug is faster and would catch it up.
const spawn = (
  spawner: Spawner,
  field: { obstacles: Obstacle[]; logos: Logo[] },
  ground: number,
  speed: number,
  distance: number,
): { spawner: Spawner; obstacles: Obstacle[]; logos: Logo[] } => {
  let { random, nextKind, untilObstacle, untilLogo } = spawner

  untilObstacle -= ground
  untilLogo -= ground
  const logos = [...field.logos]
  const obstacles = [...field.obstacles]

  if (untilLogo <= 0) {
    const [technologyValue, afterTechnology] = nextRandom(random)
    const [rowValue, afterRow] = nextRandom(afterTechnology)

    random = afterRow
    logos.push({
      technology: technologies[Math.floor(technologyValue * technologies.length)],
      box: {
        x: rules.fieldWidth + untilLogo,
        y: rules.logoRows[Math.floor(rowValue * rules.logoRows.length)],
        width: rules.logoSize,
        height: rules.logoSize,
      },
    })
    untilLogo = Infinity
  }

  if (untilObstacle <= 0) {
    const box = obstacleBox(nextKind, rules.fieldWidth + untilObstacle, speed)

    obstacles.push({ kind: nextKind, box })
    const [kindValue, afterKind] = nextRandom(random)
    const [gapValue, afterGap] = nextRandom(afterKind)
    const [logoValue, afterLogo] = nextRandom(afterGap)

    random = afterLogo
    const kind = pickKind(kindValue, distance)
    const leaveTime = (box.x + box.width) / speed
    const isBug = kind === 'bug'
    const reachSpeed = Math.min(rules.maxSpeed, speed + rules.acceleration * leaveTime) + (isBug ? rules.bugExtraSpeed : 0)
    const gap = fairGap(reachSpeed) * (1 + gapValue * rules.gapSpread) + (isBug ? rules.bugExtraSpeed * leaveTime : 0)

    untilLogo = !isBug && logoValue < rules.logoChance ? untilObstacle + box.width + (gap - rules.logoSize) / 2 : Infinity
    untilObstacle += box.width + gap
    nextKind = kind
  }

  return { spawner: { random, nextKind, untilObstacle, untilLogo }, obstacles, logos }
}

const fairGap = (speed: number) => {
  return speed * (rules.longJumpAirTime + rules.reactionTime) + 2 * rules.catWidth + rules.logoSize
}

const pickKind = (value: number, distance: number): ObstacleKind => {
  const kinds = distance < rules.allKindsFromDistance ? earlyKinds : allKinds

  return kinds[Math.floor(value * kinds.length)]
}

const scoreOf = (distance: number, bonus: number) => {
  return Math.floor(distance * rules.scorePerUnit) + bonus
}

const shift = (box: Box, by: number): Box => {
  return { ...box, x: box.x - by }
}

const isOnField = (box: Box) => {
  return box.x + box.width > 0
}

const overlaps = (a: Box, b: Box) => {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

const nextRandom = (state: number): [value: number, state: number] => {
  const next = (state + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), next | 1)

  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}
