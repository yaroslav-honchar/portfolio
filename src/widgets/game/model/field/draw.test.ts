import { deepEqual, doesNotMatch, equal, match, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { pixelWord } from '@/lib/pixel'

import type { GameState, Phase } from './Game'

import { screenPalette } from '../window/monitor'
import { catBox, createRun, obstacleBox, rules, type ObstacleKind, type Run } from './core'
import {
  catFrame,
  collectedSlot,
  drawField,
  drawLogoTile,
  fieldPixels,
  fitLogoTile,
  promptBox,
  promptLines,
  scoreText,
} from './draw'
import { logoColor, logoPixels, type LogoSpriteOf } from './logos'
import {
  bugSprite,
  calendarSprite,
  catSpriteOffset,
  catSprites,
  failingTestSprite,
  inkCell,
  pixelsPerUnit,
  spriteColors,
} from './sprites'
import { technologies } from './tech'

const state = (phase: Phase, run: Run = createRun(1), best = 0): GameState => ({ phase, run, best })
const withCat = (run: Run, pose: Run['cat']['pose'], distance = run.distance): Run => ({ ...run, distance, cat: { ...run.cat, pose } })

test('the field is a whole number of art pixels per game unit', () => {
  equal(fieldPixels.width, rules.fieldWidth * pixelsPerUnit)
  ok(Number.isInteger(rules.fieldHeight * pixelsPerUnit))
})

test('the cat stands before the first Run, shows its pose, and cycles three running frames with distance', () => {
  equal(catFrame(state('ready')), 'stand')
  const run = createRun(1)

  equal(catFrame(state('running', withCat(run, 'jump'))), 'jump')
  equal(catFrame(state('paused', withCat(run, 'duck'))), 'duck')
  const frames = [0, 0.7, 1.3, 1.9].map((distance) => catFrame(state('running', withCat(run, 'run', distance))))

  deepEqual(frames, ['run1', 'run2', 'run3', 'run1'])
  equal(catFrame(state('running', withCat(run, 'run', 0.1))), catFrame(state('running', withCat(run, 'run', 0.2))))
})

test('each phase has its prompt; a running Run has none; game over names the final score', () => {
  const run = { ...createRun(1), score: 1234 }

  deepEqual(promptLines(state('ready')), ['Space or tap to start'])
  deepEqual(promptLines(state('paused', run)), ['paused', 'Space or tap to resume'])
  deepEqual(promptLines(state('over', run)), ['game over', 'final score 1234', 'Space or tap to play again'])
  deepEqual(promptLines(state('running', run)), [])
})

const stoppedBy = (run: Run, kind: ObstacleKind): Run => ({ ...run, isOver: true, obstacles: [{ kind, box: obstacleBox(kind, rules.catX, run.speed) }] })
const endings: Record<ObstacleKind, string> = {
  bug: 'a bug got you',
  'failing-test': 'a failing test got you',
  'merge-conflict': 'stopped by a merge conflict',
  deadline: 'a deadline got you',
}
const obstacleKinds = Object.keys(endings) as ObstacleKind[]

test('game over names the Obstacle that ended the Run', () => {
  for (const kind of obstacleKinds) equal(promptLines(state('over', stoppedBy(createRun(1), kind)))[0], endings[kind])
})

test('with Touch keys (a Phone) the prompts name the ↑ jump key and Play again, never a tap', () => {
  const run = { ...createRun(1), score: 1234 }

  deepEqual(promptLines(state('ready'), true), ['press ↑ jump to start'])
  deepEqual(promptLines(state('paused', run), true), ['paused', 'press ↑ jump to resume'])
  deepEqual(promptLines(state('over', run), true), ['game over', 'final score 1234', 'play again below'])
  deepEqual(promptLines(state('running', run), true), [])
  for (const phase of ['ready', 'paused', 'over'] as const)
    for (const line of promptLines(state(phase, run), true)) doesNotMatch(line, /tap/i, `${phase}: ${line}`)
  doesNotMatch(promptLines(state('over', run), true).join(' '), /press/, 'no key to press at game over: Play again is a button')
})

test('the ready and game over prompts fit the playing field to the right of the cat, below the score', () => {
  const run = { ...createRun(1), score: 9_999_999 }
  const catRight = Math.round((rules.catX + rules.catWidth) * pixelsPerUnit)
  const groundY = 14 + rules.fieldHeight * pixelsPerUnit

  const states = [state('ready', run), state('over', run), ...obstacleKinds.map((kind) => state('over', stoppedBy(run, kind)))]

  for (const [shown, hasTouchKeys] of states.flatMap((shown) => [[shown, false], [shown, true]] as const)) {
    const lines = promptLines(shown, hasTouchKeys)
    const box = promptBox(lines)
    const phase = lines[0]

    ok(box.x > catRight, `${phase}: prompt covers the cat`)
    ok(box.x + box.width <= fieldPixels.width, `${phase}: prompt leaves the field`)
    ok(box.y >= 14 && box.y + box.height <= groundY, `${phase}: prompt overlaps the score or the ground`)
  }

  ok(pixelWord(scoreText(9_999_999, 0)).width < fieldPixels.width / 2)
})

test('sprites are rectangular and use only known colour cells', () => {
  const sprites = { ...catSprites, bugSprite, failingTestSprite, calendarSprite }
  const cells = new Set(['.', inkCell, ...Object.keys(spriteColors)])

  for (const [name, sprite] of Object.entries(sprites)) {
    for (const row of sprite) {
      equal(row.length, sprite[0].length, `${name}: ragged row "${row}"`)
      for (const cell of row) ok(cells.has(cell), `${name}: unknown cell "${cell}"`)
    }
  }

  for (const color of Object.values(spriteColors)) match(color, /^#[0-9a-f]{6}$/)
})

test('cat sprites match the hit box: upright frames one unit tall, the duck frame under head height', () => {
  const run = createRun(1)
  const upright = catBox(run).height * pixelsPerUnit

  for (const frame of ['stand', 'run1', 'run2', 'run3', 'jump'] as const) equal(catSprites[frame].length, upright, frame)
  const duckTop = catSprites.duck.length
  const deadlineBottom = obstacleBox('deadline', 0, run.speed).y * pixelsPerUnit

  ok(duckTop < deadlineBottom, 'the ducking cat is drawn under a deadline')
  ok(catSprites.stand[0].length - catSpriteOffset >= rules.catWidth * pixelsPerUnit)
})

test('obstacle sprites are about the size of their hit boxes', () => {
  const near = (pixels: number, units: number) => Math.abs(pixels - units * pixelsPerUnit) <= 1

  for (const [kind, sprite] of [['bug', bugSprite], ['failing-test', failingTestSprite]] as const) {
    const box = obstacleBox(kind, 0, rules.startSpeed)

    ok(near(sprite[0].length, box.width) && near(sprite.length, box.height), kind)
  }

  ok(near(calendarSprite[0].length, obstacleBox('deadline', 0, rules.startSpeed).width))
})

test('a logo\'s art fills its hit box exactly', () => {
  equal(Math.round(rules.logoSize * pixelsPerUnit), logoPixels)
  ok(Math.abs(rules.logoSize * pixelsPerUnit - logoPixels) < 1e-9)
})

test('the collected row holds all 15 Technologies inside the field, under the ground, below the cat and every Obstacle', () => {
  const groundBottom = 14 + rules.fieldHeight * pixelsPerUnit + 6
  const slots = technologies.map((_, i) => collectedSlot(i))

  for (const [i, slot] of slots.entries()) {
    for (const value of Object.values(slot)) ok(Number.isInteger(value), `slot ${i}: ${JSON.stringify(slot)}`)
    ok(slot.x >= 0 && slot.x + slot.width <= fieldPixels.width, `slot ${i} leaves the field sideways`)
    ok(slot.y >= groundBottom && slot.y + slot.height <= fieldPixels.height, `slot ${i} is not under the ground`)
    equal(slot.width, logoPixels)
    if (i > 0) ok(slot.x >= slots[i - 1].x + slots[i - 1].width + 1, `slot ${i} touches slot ${i - 1}`)
  }
})

const recordingContext = () => {
  const calls: { name: string; args: unknown[] }[] = []
  let smoothing: boolean | undefined
  const record = (name: string) => (...args: unknown[]) => void calls.push({ name, args })
  const context = {
    fillStyle: '',
    set imageSmoothingEnabled(value: boolean) {
      smoothing = value
    },
    get imageSmoothingEnabled() {
      return smoothing ?? true
    },
    setTransform: record('setTransform'),
    fillRect: record('fillRect'),
    fill: record('fill'),
    save: record('save'),
    restore: record('restore'),
    translate: record('translate'),
  }

  return { context: context as unknown as CanvasRenderingContext2D, calls, smoothing: () => smoothing }
}

class FakePath2D {
  readonly d: string
  constructor(d: string) {
    this.d = d
  }
}
Object.assign(globalThis, { Path2D: FakePath2D })

const palette = screenPalette

const checkerboard = Array.from({ length: logoPixels }, (_, y) => (y % 2 ? '#.' : '.#').repeat(logoPixels / 2))
const readable = '#3178c6'
const unreadable = '#61dafb'
const brands: Partial<Record<(typeof technologies)[number], string>> = { React: unreadable }
const logoArt: LogoSpriteOf = (technology) => ({ mask: checkerboard, brand: brands[technology] ?? readable })

const busyRun = (): Run => {
  const run = createRun(3)
  const kinds: ObstacleKind[] = ['bug', 'failing-test', 'merge-conflict', 'deadline']

  return {
    ...run,
    distance: 123.4567,
    score: 4321,
    cat: { ...run.cat, pose: 'jump', y: 0.8137 },
    obstacles: kinds.map((kind, i) => ({ kind, box: obstacleBox(kind, 4.33 + i * 4.71, 13.7) })),
    logos: [{ technology: technologies[0], box: { x: 21.29, y: rules.logoRows[1], width: rules.logoSize, height: rules.logoSize } }],
    collected: technologies,
  }
}

test('the field is drawn only in whole art pixels under one whole scale, without smoothing', () => {
  const states: GameState[] = [state('ready'), state('running', busyRun()), state('paused', busyRun()), state('over', busyRun())]

  for (const scale of [1, 2, 3]) {
    for (const drawn of states) {
      const { context, calls, smoothing } = recordingContext()

      drawField(context, drawn, palette, scale, logoArt)
      const label = `${drawn.phase} at scale ${scale}`

      deepEqual(calls[0], { name: 'setTransform', args: [scale, 0, 0, scale, 0, 0] }, label)
      equal(calls.filter((call) => call.name === 'setTransform').length, 1, label)
      equal(smoothing(), false, label)
      const rects = calls.filter((call) => call.name === 'fillRect')

      ok(rects.length > 10, label)
      for (const { name, args } of calls.filter((call) => call.name === 'fillRect' || call.name === 'translate'))
        for (const value of args) ok(Number.isInteger(value), `${label}: ${name}(${args.join(', ')})`)

      for (const { args } of calls.filter((call) => call.name === 'fill')) {
        const path = (args[0] as FakePath2D).d

        ok(path.length > 0, label)
        for (const value of path.match(/-?[\d.]+/g) ?? []) ok(Number.isInteger(Number(value)), `${label}: path ${value}`)
      }
    }
  }
})

const textsDrawn = (calls: ReturnType<typeof recordingContext>['calls']) => {
  return calls.filter((call) => call.name === 'fill').map((call) => (call.args[0] as FakePath2D).d)
}

test('the score bar shows the best beside the score once there is one, and both fit it with 6 digits each', () => {
  equal(scoreText(1234, 0), 'score 1234')
  equal(scoreText(1234, 56), 'best 56  score 1234')
  ok(4 + pixelWord(scoreText(999_999, 999_999)).width + 4 <= fieldPixels.width)

  const run = { ...busyRun(), score: 999_999 }

  for (const phase of ['ready', 'running', 'over'] as const) {
    const withBest = recordingContext()
    const withoutBest = recordingContext()

    drawField(withBest.context, state(phase, run, 999_999), palette, 1, logoArt)
    drawField(withoutBest.context, state(phase, run), palette, 1, logoArt)
    ok(textsDrawn(withBest.calls).includes(pixelWord(scoreText(999_999, 999_999)).path), phase)
    ok(textsDrawn(withoutBest.calls).includes(pixelWord(scoreText(999_999, 0)).path), phase)
    ok(!textsDrawn(withoutBest.calls).includes(pixelWord(scoreText(999_999, 999_999)).path), `${phase}: best 0 is none`)
  }
})

test('a paused Run shows only how to resume, in the score bar left of a 6-digit score, and no panel', () => {
  const run = { ...busyRun(), score: 999_999 }
  const running = recordingContext()

  drawField(running.context, state('running', run), palette, 1, logoArt)
  const scoreLeft = fieldPixels.width - 4 - pixelWord(scoreText(run.score, 0)).width

  for (const [hasTouchKeys, line] of [[false, 'Space or tap to resume'], [true, 'press ↑ jump to resume']] as const) {
    const paused = recordingContext()

    drawField(paused.context, state('paused', run, 999_999), palette, 1, logoArt, false, hasTouchKeys)
    const added = paused.calls.slice(running.calls.length)

    deepEqual(paused.calls.slice(0, running.calls.length), running.calls, 'the field and the score are drawn as while running without a best')
    deepEqual(added.map((call) => call.name), ['save', 'translate', 'fill', 'restore'], 'one text, no panel')
    deepEqual(added[1].args, [4, 3])
    equal((added[2].args[0] as FakePath2D).d, pixelWord(line).path)
    ok(4 + pixelWord(line).width + 8 <= scoreLeft, `"${line}" runs into the score`)
  }
})

test('the field is drawn only in the screen palette, the sprites\' fixed colours and logo colours — nothing of the page theme', () => {
  const allowed = new Set<string>([...Object.values(palette), ...Object.values(spriteColors), readable])

  for (const drawn of [state('ready'), state('running', busyRun()), state('paused', busyRun()), state('over', busyRun())]) {
    const used = new Set<string>()
    const context = {
      fillStyle: '',
      imageSmoothingEnabled: true,
      setTransform() {},
      fillRect() {
        used.add(context.fillStyle)
      },
      fill() {
        used.add(context.fillStyle)
      },
      save() {},
      restore() {},
      translate() {},
    }

    drawField(context as unknown as CanvasRenderingContext2D, drawn, palette, 1, logoArt)
    for (const color of used) ok(allowed.has(color), `${drawn.phase}: ${color}`)
    ok(used.has(palette.ink) && used.has(palette.background), drawn.phase)
  }
})

test('the still preview draws the ready field without its prompt', () => {
  const ready = recordingContext()

  drawField(ready.context, state('ready'), palette, 2, logoArt)
  const still = recordingContext()

  drawField(still.context, state('ready'), palette, 2, logoArt, true)
  ok(still.calls.length < ready.calls.length, 'the prompt is left out')
  deepEqual(still.calls, ready.calls.slice(0, still.calls.length), 'everything else is drawn the same')
})

const rectsIn = (color: string, collected: Run['collected']) => {
  const calls: { style: string; rect: number[] }[] = []
  const context = {
    fillStyle: '',
    imageSmoothingEnabled: true,
    setTransform() {},
    fillRect(...rect: number[]) {
      calls.push({ style: context.fillStyle, rect })
    },
    fill() {},
    save() {},
    restore() {},
    translate() {},
  }

  drawField(context as unknown as CanvasRenderingContext2D, state('running', { ...createRun(1), collected }), palette, 1, logoArt)
  return calls.filter((call) => call.style === color).map((call) => call.rect)
}

test('a collected logo is painted cell by cell in its slot, in its brand colour or the ink when that is unreadable', () => {
  const slot = collectedSlot(1)
  const blue = rectsIn(readable, ['React', 'TypeScript'])

  equal(blue.length, logoPixels * (logoPixels / 2))

  for (const [x, y, width, height] of blue) {
    ok(x >= slot.x && x + width <= slot.x + slot.width && y >= slot.y && y + height <= slot.y + slot.height, `${x},${y} outside slot 1`)
    equal(height, 1)
  }

  deepEqual(blue[0], [slot.x + 1, slot.y, 1, 1])

  equal(logoColor(unreadable, palette), palette.ink)
  equal(rectsIn(unreadable, ['React']).length, 0)
  const first = collectedSlot(0)
  const inkInSlot = rectsIn(palette.ink, ['React']).filter(([x, y]) => x >= first.x && x < first.x + first.width && y >= first.y && y < first.y + first.height)

  equal(inkInSlot.length, logoPixels * (logoPixels / 2))
})

test('a new Run with nothing collected paints nothing in the collected row', () => {
  const row = { top: collectedSlot(0).y, bottom: collectedSlot(0).y + logoPixels }
  const inRow = (rects: number[][]) => rects.filter(([, y, , height]) => y < row.bottom && y + height > row.top && height < fieldPixels.height)

  for (const color of [palette.ink, palette.muted, readable]) deepEqual(inRow(rectsIn(color, [])), [], color)
  ok(inRow(rectsIn(readable, ['TypeScript'])).length > 0)
})

test('a Your stack tile has a whole pixel scale near the size asked for and is drawn in whole art pixels', () => {
  for (const [size, ratio, scale] of [[32, 1, 2], [32, 2, 4], [32, 1.25, 3], [32, 3, 6], [4, 1, 1]]) {
    const fit = fitLogoTile(size, ratio)

    equal(fit.scale, scale, `${size}px at ${ratio}x`)
    equal(fit.size, logoPixels * scale)
    equal(fit.cssSize, fit.size / ratio)
  }

  const { context, calls, smoothing } = recordingContext()

  Object.assign(context, { clearRect: (...args: number[]) => void calls.push({ name: 'clearRect', args }) })
  drawLogoTile(context, checkerboard, '#3178c6', 3)
  deepEqual(calls[0], { name: 'setTransform', args: [3, 0, 0, 3, 0, 0] })
  deepEqual(calls[1], { name: 'clearRect', args: [0, 0, logoPixels, logoPixels] })
  equal(smoothing(), false)
  const rects = calls.filter((call) => call.name === 'fillRect')

  equal(rects.length, logoPixels * (logoPixels / 2))
  for (const { args } of rects) for (const value of args) ok(Number.isInteger(value))
  equal(context.fillStyle, '#3178c6')
})
