import { deepEqual, equal, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { catBox, createRun, hitObstacle, obstacleBox, rules, stepRun, type Box, type Input, type ObstacleKind, type Run } from './core'
import { technologies } from './tech'

const frame = 1 / 60
const idle: Input = { jump: false, duck: false }
const jump: Input = { jump: true, duck: false }
const duck: Input = { jump: false, duck: true }

const emptyRun = (seed = 1): Run => {
  const run = createRun(seed)

  return { ...run, spawner: { ...run.spawner, untilObstacle: Infinity, untilLogo: Infinity } }
}

const withObstacle = (run: Run, kind: ObstacleKind, ahead: number): Run => {
  return { ...run, obstacles: [{ kind, box: obstacleBox(kind, rules.catX + rules.catWidth + ahead, run.speed) }] }
}

const play = (run: Run, seconds: number, input: (time: number) => Input = () => idle): Run[] => {
  const states = [run]

  for (let time = 0; time < seconds - 1e-9; time += frame) states.push(stepRun(states[states.length - 1], input(time), frame))
  return states
}

const last = (states: Run[]) => states[states.length - 1]
const peak = (states: Run[]) => Math.max(...states.map((s) => s.cat.y))
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
const jumpAt = (at: number, hold: number) => (time: number) => (time >= at - 1e-9 && time < at + Math.max(hold, frame) - 1e-9 ? jump : idle)

const measureJump = (hold: number) => {
  const states = play(emptyRun(), 2, jumpAt(0, hold))
  const landing = states.findIndex((s, i) => i > 1 && s.cat.pose !== 'jump')

  return { airTime: (landing - 1) * frame, height: peak(states) }
}

const shortJump = measureJump(0)
const longJump = measureJump(rules.maxJumpHold)

test('a jump leaves the ground, rises, lands back on it and stays there', () => {
  const states = play(emptyRun(), 2, jumpAt(0, 0))
  const heights = states.map((s) => s.cat.y)

  ok(heights[2] > 0, 'airborne right after the press')
  ok(heights.every((y) => y >= 0), 'never below the ground')
  const top = heights.indexOf(peak(states))

  ok(top > 2 && heights[top] > heights[1])
  const landed = heights.findIndex((y, i) => i > top && y === 0)

  ok(landed > top, 'lands')
  ok(heights.slice(landed).every((y) => y === 0), 'stays on the ground without a press')
  equal(last(states).cat.pose, 'run')
})

test('holding the jump longer jumps strictly higher, both bounded by the maximum height', () => {
  ok(longJump.height > shortJump.height + 0.5)
  ok(measureJump(0.15).height > shortJump.height)
  ok(measureJump(rules.maxJumpHold).height > measureJump(0.15).height)
  for (const hold of [0, 0.1, rules.maxJumpHold, 1, 5]) ok(measureJump(hold).height <= rules.maxJumpHeight)
})

test('holding the jump through a landing does not jump again', () => {
  const states = play(emptyRun(), 3, () => jump)

  equal(last(states).cat.y, 0)
})

test('ducking lowers the top of the hit box; releasing restores the running box', () => {
  const run = emptyRun()
  const running = catBox(stepRun(run, idle, frame))
  const ducking = catBox(stepRun(run, duck, frame))
  const released = catBox(stepRun(stepRun(run, duck, frame), idle, frame))

  equal(ducking.y, running.y)
  ok(ducking.y + ducking.height < running.y + running.height)
  deepEqual(released, running)
})

test('speed never drops, grows over a long run and stays under the maximum', () => {
  const states = play(emptyRun(), 200)

  for (let i = 1; i < states.length; i++) ok(states[i].speed >= states[i - 1].speed)
  ok(states[600].speed > states[0].speed)
  equal(last(states).speed, rules.maxSpeed)
  ok(stepRun(last(states), idle, 1000).speed <= rules.maxSpeed)
})

test('score never drops and a longer run without pick-ups scores higher', () => {
  const states = play(emptyRun(), 20)

  for (let i = 1; i < states.length; i++) ok(states[i].score >= states[i - 1].score)
  ok(states[600].score > states[300].score)
  ok(states[300].score > 0)
})

test('a bug moves towards the cat faster than the ground; a failing test moves with it and is taller than the cat', () => {
  const bug = withObstacle(emptyRun(), 'bug', 10)
  const run = { ...bug, obstacles: [...bug.obstacles, ...withObstacle(emptyRun(), 'failing-test', 15).obstacles] }
  const next = stepRun(run, idle, frame)
  const ground = next.distance - run.distance
  const travelled = (i: number) => run.obstacles[i].box.x - next.obstacles[i].box.x

  ok(travelled(0) > ground + 1e-9)
  ok(Math.abs(travelled(1) - ground) < 1e-9)
  ok(run.obstacles[1].box.height > catBox(run).height)
})

test('running into an obstacle ends the run and further steps change nothing', () => {
  const states = play(withObstacle(emptyRun(), 'failing-test', 3), 2)
  const over = states.find((s) => s.isOver)

  ok(over)
  ok(overlaps(catBox(over), over.obstacles[0].box))
  for (const input of [idle, jump, duck, { jump: true, duck: true }])
    for (const elapsed of [frame, 1, 100]) equal(stepRun(over, input, elapsed), over)
  equal(last(states), over)
})

const approach = (kind: ObstacleKind) => withObstacle(emptyRun(), kind, 6)

const jumpMoments = (kind: ObstacleKind) => {
  const hit = play(approach(kind), 3).findIndex((s) => s.isOver)

  return Array.from({ length: hit }, (_, i) => i * frame)
}

test('a finished Run names the Obstacle the cat ran into, not the others on the field', () => {
  for (const kind of ['bug', 'failing-test', 'merge-conflict', 'deadline'] as const) {
    const run = withObstacle(emptyRun(), kind, 1)
    const other: ObstacleKind = kind === 'bug' ? 'deadline' : 'bug'
    const ahead = { kind: other, box: obstacleBox(other, rules.catX + 15, run.speed) }
    const start = { ...run, obstacles: [ahead, ...run.obstacles] }
    const over = last(play(start, 1))

    equal(hitObstacle(start), undefined, `${kind}: nothing is hit yet`)
    ok(over.isOver, kind)
    equal(over.obstacles.length, 2)
    equal(hitObstacle(over)?.kind, kind)
  }
})

test('a deadline hits a running or jumping cat; a ducking cat passes under it', () => {
  ok(last(play(approach('deadline'), 3)).isOver, 'running')
  for (const at of jumpMoments('deadline'))
    for (const hold of [0, 0.15, rules.maxJumpHold]) ok(last(play(approach('deadline'), 3, jumpAt(at, hold))).isOver, `jump at ${at}, held ${hold}`)
  const ducked = play(approach('deadline'), 3, () => duck)

  ok(!last(ducked).isOver)
  ok(last(ducked).obstacles.every((o) => o.box.x + o.box.width < rules.catX), 'the deadline has passed')
})

test('a merge conflict needs a long jump: running or any short jump hits it, a held jump clears it', () => {
  ok(last(play(approach('merge-conflict'), 3)).isOver, 'running')
  const moments = jumpMoments('merge-conflict')

  for (const at of moments) ok(last(play(approach('merge-conflict'), 3, jumpAt(at, 0))).isOver, `short jump at ${at}`)
  const cleared = moments.filter((at) => !last(play(approach('merge-conflict'), 3, jumpAt(at, rules.maxJumpHold))).isOver)

  ok(cleared.length > 0)
})

const withLogo = (run: Run, technology: (typeof technologies)[number], ahead: number): Run => {
  const box = { x: rules.catX + rules.catWidth + ahead, y: rules.logoRows[0], width: rules.logoSize, height: rules.logoSize }

  return { ...run, logos: [...run.logos, { technology, box }] }
}

test('picking up a logo removes it, adds the bonus and lists the technology once', () => {
  const run = withLogo(withLogo(emptyRun(), 'React', 1), 'React', 4)
  const states = play(run, 1)
  const first = states.findIndex((s) => s.collected.length > 0)

  ok(first > 0)
  deepEqual(states[first].collected, ['React'])
  equal(states[first].logos.length, 1)
  equal(states[first].bonus, rules.logoBonus)
  ok(states[first].score >= states[first - 1].score + rules.logoBonus)
  const end = last(states)

  equal(end.logos.length, 0)
  equal(end.bonus, 2 * rules.logoBonus)
  deepEqual(end.collected, ['React'])
})

test('one long elapsed time detects the same collision and pick-up as many small steps', () => {
  // In one unsplit step the bug would be carried past the cat.
  const crash = withObstacle(emptyRun(), 'bug', 0.5)

  ok((rules.startSpeed + rules.bugExtraSpeed) * rules.maxElapsed > 0.5 + rules.catWidth + crash.obstacles[0].box.width)
  const longCrash = stepRun(crash, idle, rules.maxElapsed)
  const shortCrash = last(play(crash, rules.maxElapsed))

  ok(longCrash.isOver && shortCrash.isOver)
  ok(Math.abs(longCrash.distance - shortCrash.distance) < 1e-6)
  ok(Math.abs(longCrash.obstacles[0].box.x - shortCrash.obstacles[0].box.x) < 1e-6)

  const pickUp = withLogo(emptyRun(), 'Docker', 0.5)
  const longPickUp = stepRun(pickUp, idle, rules.maxElapsed)
  const shortPickUp = last(play(pickUp, rules.maxElapsed))

  deepEqual(longPickUp.collected, ['Docker'])
  deepEqual(longPickUp.collected, shortPickUp.collected)
  equal(longPickUp.bonus, rules.logoBonus)
  ok(Math.abs(longPickUp.distance - shortPickUp.distance) < 1e-6)
})

test('an elapsed time above the cap simulates only `maxElapsed`, and Infinity returns a finite Run', () => {
  const run = emptyRun()

  equal(stepRun(run, idle, 60).distance, stepRun(run, idle, rules.maxElapsed).distance)
  const after = stepRun(run, idle, Infinity)

  for (const value of [after.distance, after.speed, after.score, after.cat.y]) ok(Number.isFinite(value))
  ok(after.distance > 0)
  ok(Number.isFinite(stepRun(after, jump, Infinity).cat.y))
})

const humanReaction = 0.25

test('the measured highest jump matches the air time the spawner plans with; the ready margin fits a human', () => {
  ok(Math.abs(longJump.airTime - rules.longJumpAirTime) <= frame)
  ok(rules.reactionTime >= humanReaction)
})

const fairGap = (closing: number) => closing * (rules.longJumpAirTime + rules.reactionTime) + 2 * rules.catWidth + rules.logoSize

const seeds = Array.from({ length: 100 }, (_, i) => i * 7919 + 1)
const botFrame = 1 / 30
const botSeconds = 90

const bot = (run: Run, wasJumping: boolean): Input => {
  const cat = catBox(run)
  const next = run.obstacles.filter((o) => o.box.x + o.box.width > cat.x).sort((a, b) => a.box.x - b.box.x)[0]

  if (run.cat.pose === 'jump') return jump
  if (!next) return idle
  const closing = run.speed + (next.kind === 'bug' ? rules.bugExtraSpeed : 0)
  const distance = next.box.x - (cat.x + cat.width)

  if (next.kind === 'deadline') return distance < closing * 0.3 ? duck : idle
  return distance < closing * 0.2 && !wasJumping ? jump : idle
}

type RunRecord = {
  survived: boolean
  appearances: { kind: ObstacleKind; distance: number }[]
  logos: number
  violations: string[]
}

const simulate = (seed: number): RunRecord => {
  const record: RunRecord = { survived: false, appearances: [], logos: 0, violations: [] }
  let run = createRun(seed)
  let input = idle

  for (let time = 0; time < botSeconds && !run.isOver; time += botFrame) {
    input = bot(run, input.jump)
    const next = stepRun(run, input, botFrame)

    check(run, next, record)
    // Everything moves left, so an obstacle right of all earlier ones has just entered.
    const entered = next.obstacles.filter((o) => run.obstacles.every((p) => o.box.x > p.box.x))

    record.appearances.push(...entered.map(({ kind }) => ({ kind, distance: next.distance })))
    record.logos += Math.max(0, next.logos.length - run.logos.length)
    run = next
  }

  record.survived = !run.isOver
  return record
}

const check = (before: Run, after: Run, record: RunRecord) => {
  const fail = (message: string) => record.violations.length < 5 && record.violations.push(`${message} at ${after.distance.toFixed(1)}`)

  if (after.speed < before.speed || after.speed > rules.maxSpeed) fail('speed')
  if (after.score < before.score) fail('score')
  if (after.collected.some((t) => !technologies.includes(t))) fail('collected')
  const cat = catBox(after)
  const obstacles = [...after.obstacles].sort((a, b) => a.box.x - b.box.x)

  for (let i = 0; i + 1 < obstacles.length; i++) {
    const [first, second] = [obstacles[i].box, obstacles[i + 1].box]

    if (first.x + first.width <= cat.x) continue
    const closing = after.speed + (obstacles[i + 1].kind === 'bug' ? rules.bugExtraSpeed : 0)

    if (second.x - (first.x + first.width) < fairGap(closing) - 1e-9) fail(`gap ${obstacles[i].kind} → ${obstacles[i + 1].kind}`)
  }

  for (const logo of after.logos) {
    if (obstacles.some((o) => overlaps(o.box, logo.box))) fail('logo overlaps an obstacle')
    if (logo.box.y >= rules.catHeight + shortJump.height) fail('logo out of reach of a short jump')
    if (logo.box.x <= cat.x + cat.width) continue
    const previous = obstacles.filter((o) => o.box.x + o.box.width <= logo.box.x).at(-1)
    const following = obstacles.find((o) => o.box.x >= logo.box.x + logo.box.width)

    if (following?.kind === 'bug') fail('logo in front of a bug')
    const room = (after.speed * shortJump.airTime + rules.catWidth) / 2

    if (previous && previous.box.x + previous.box.width > cat.x && logo.box.x - (previous.box.x + previous.box.width) < room) fail('no room before a logo')
    if (following && following.box.x - (logo.box.x + logo.box.width) < room) fail('no room after a logo')
  }
}

const records = seeds.map(simulate)

test('long runs over 100 seeds: the bot survives every one, so every obstacle can be passed', () => {
  const lost = seeds.filter((_, i) => !records[i].survived)

  deepEqual(lost, [])
})

test('obstacle gaps always leave room to land, react and jump for a logo; logos never overlap obstacles, never sit in front of a bug and are reachable', () => {
  const violations = records.flatMap((r, i) => r.violations.map((v) => `seed ${seeds[i]}: ${v}`))

  deepEqual(violations, [])
})

test('only bugs and failing tests appear before the named point; later all four kinds appear in most runs', () => {
  for (const record of records)
    for (const { kind, distance } of record.appearances)
      if (kind === 'merge-conflict' || kind === 'deadline') ok(distance >= rules.allKindsFromDistance, `${kind} at ${distance}`)
  const allFour = records.filter((r) => new Set(r.appearances.map((a) => a.kind)).size === 4)

  ok(allFour.length > seeds.length * 0.8, `${allFour.length} of ${seeds.length}`)
})

test('logos appear in long runs', () => {
  ok(records.every((r) => r.logos > 0))
})

test('the same seed and inputs replay every state; different seeds give different obstacles', () => {
  const replay = (seed: number) => {
    const states = [createRun(seed)]
    let input = idle

    for (let i = 0; i < 1500; i++) {
      input = bot(states[i], input.jump)
      states.push(stepRun(states[i], input, i % 3 === 0 ? 0.05 : botFrame))
    }

    return states
  }

  deepEqual(replay(42), replay(42))
  const sequence = (seed: number) => replay(seed).flatMap((s) => s.obstacles.map((o) => `${o.kind}@${o.box.width.toFixed(2)}`)).join()
  const distinct = new Set(seeds.slice(0, 5).map(sequence))

  ok(distinct.size > 1)
})
