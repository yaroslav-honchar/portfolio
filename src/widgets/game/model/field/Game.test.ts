import { deepEqual, equal, notEqual, ok } from 'node:assert/strict'
import { onTestFinished, test, vi } from 'vitest'

import { setSoundOn } from '@/lib/sound'

import { endingText, fieldPixels, type FieldFit } from './draw'
import { Game, maxFrameSeconds, type GameSnapshot, type GameState } from './Game'
import { GameSound } from './GameSound'
import { stubAudio } from './stubAudio'

const fit: FieldFit = {
  scale: 2,
  width: fieldPixels.width * 2,
  height: fieldPixels.height * 2,
  cssWidth: fieldPixels.width,
  cssHeight: fieldPixels.height,
}
const mode = { isStill: false, hasTouchKeys: false }
const seed = 7

vi.stubGlobal('Path2D', class {})
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
vi.spyOn(Math, 'random').mockReturnValue(seed / 2 ** 32)

const { follow } = GameSound.prototype

const gameHarness = () => {
  const frames = new Map<number, (time: number) => void>()
  let requests = 0
  let drawingCalls = 0
  let saves = 0

  const countCall = () => {
    drawingCalls++
  }

  const canvas = { width: fieldPixels.width, height: fieldPixels.height }
  const context = { canvas, fillStyle: '', imageSmoothingEnabled: true, setTransform: countCall, fillRect: countCall, fill: countCall, save: countCall, restore: countCall, translate: countCall }
  const items = new Map<string, string>()
  const drawn: { state: GameState; saves: number }[] = []
  const published: { snapshot: GameSnapshot | null; storedBest: unknown }[] = []
  const { calls: soundCalls } = stubAudio()

  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) => (frames.set(++requests, callback), requests))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id))
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, text: string) => {
      if (key === 'yh-game') saves++
      items.set(key, text)
    },
  })
  vi.spyOn(GameSound.prototype, 'follow').mockImplementation(function (this: GameSound, state) {
    drawn.push({ state, saves })
    follow.call(this, state)
  })
  setSoundOn(true)
  const game = new Game(context as unknown as CanvasRenderingContext2D)

  game.subscribe(() => published.push({ snapshot: game.snapshot(), storedBest: JSON.parse(items.get('yh-game') ?? '{}').best }))
  onTestFinished(() => game.dispose())

  return {
    game,
    canvas,
    items,
    drawn,
    published,
    soundCalls,
    last: () => drawn.at(-1)!.state,
    lastPublished: () => published.at(-1)!.snapshot!,
    phases: () => published.map(({ snapshot }) => snapshot?.state.phase),
    finished: () => published.flatMap(({ snapshot }) => (snapshot?.state.phase === 'over' ? [snapshot.state.run] : [])),
    saves: () => saves,
    drawingCalls: () => drawingCalls,
    hasFrame: () => frames.size > 0,
    requests: () => requests,
    frame(time: number) {
      equal(frames.size, 1, 'exactly one frame is requested')
      const [[id, callback]] = frames

      frames.delete(id)
      callback(time)
    },
  }
}

const runFrames = (harness: ReturnType<typeof gameHarness>, from: number, until: number, step = 16) => {
  for (let time = from; time < until && harness.hasFrame(); time += step) harness.frame(time)
}

test('the game starts ready and requests no frame until a Run is started', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  equal(harness.last().phase, 'ready')
  equal(harness.last().run.distance, 0)
  equal(harness.hasFrame(), false)
  harness.game.hold({ jump: true, duck: false })
  harness.game.pause()
  equal(harness.hasFrame(), false)
  equal(harness.last().phase, 'ready')
})

test('start runs a Run frame by frame; a second start while running does nothing', () => {
  const harness = gameHarness()

  equal(harness.game.start(), true)
  equal(harness.last().phase, 'running')
  runFrames(harness, 1000, 2000)
  const run = harness.last().run

  ok(run.distance > 0)
  equal(harness.game.start(), false)
  equal(harness.last().run, run)
})

test('a pause keeps the Run and stops frames; after start the Run continues without a jump forward', () => {
  const harness = gameHarness()

  harness.game.start()
  runFrames(harness, 0, 500)
  harness.game.pause()
  const paused = harness.last()

  equal(paused.phase, 'paused')
  equal(harness.hasFrame(), false)

  harness.game.start()
  equal(harness.last().run, paused.run, 'continues the same Run')
  harness.frame(60_000)
  equal(harness.last().run.distance, paused.run.distance)
  harness.frame(120_000)
  const gained = harness.last().run.distance - paused.run.distance

  ok(gained > 0 && gained <= paused.run.speed * maxFrameSeconds * 1.05, `moved ${gained} units in one long frame`)
})

test('a Run that hits an Obstacle ends in game over, and start begins a new Run at score 0', () => {
  const harness = gameHarness()

  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.last().phase, 'over')
  equal(harness.hasFrame(), false)
  ok(harness.last().run.score > 0)

  equal(harness.game.start(), true)
  equal(harness.last().phase, 'running')
  equal(harness.last().run.score, 0)
})

test('game over records each finished Run exactly once, before its game-over state is drawn', () => {
  const harness = gameHarness()

  harness.game.start()
  harness.frame(0)
  harness.game.pause()
  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.saves(), 1)
  equal(harness.drawn.at(-1)!.saves, 1, 'saved by the time the over state is drawn')
  equal(harness.drawn.at(-2)!.saves, 0)
  equal(harness.finished().length, 1)
  equal(harness.finished()[0], harness.last().run)
  equal(harness.finished()[0].isOver, true)

  harness.game.setMode(mode)
  harness.game.pause()
  equal(harness.saves(), 1)
  equal(harness.finished().length, 1)

  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.saves(), 2)
  equal(harness.finished().length, 2)
  notEqual(harness.finished()[1], harness.finished()[0])
})

test('every state of a Run carries the best saved when it began; the next Run reads the best again', () => {
  const harness = gameHarness()
  const saveBest = (best: number) => harness.items.set('yh-game', JSON.stringify({ v: 1, best, stack: [] }))

  saveBest(1_000_000)
  harness.game.reset()
  equal(harness.last().best, 1_000_000, 'ready')
  harness.game.start()
  harness.frame(0)
  saveBest(2_000_000)
  harness.game.pause()
  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.last().phase, 'over')
  deepEqual(new Set(harness.drawn.slice(1).map(({ state }) => state.best)), new Set([1_000_000]), 'unchanged during the Run and at its end')

  harness.game.start()
  equal(harness.last().best, 2_000_000)
})

test('pause and start release held input', () => {
  const harness = gameHarness()

  harness.game.start()
  harness.frame(0)
  harness.game.hold({ jump: false, duck: true })
  harness.frame(16)
  equal(harness.last().run.cat.pose, 'duck')
  harness.game.pause()
  harness.game.start()
  harness.frame(1000)
  harness.frame(1016)
  equal(harness.last().run.cat.pose, 'run')
})

test('dispose cancels the pending frame', () => {
  const harness = gameHarness()

  harness.game.start()
  equal(harness.hasFrame(), true)
  harness.game.dispose()
  equal(harness.hasFrame(), false)
})

test('a new Run after game over does not count the wait on the game-over screen', () => {
  const harness = gameHarness()

  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.last().phase, 'over')

  harness.game.start()
  harness.frame(180_000)
  equal(harness.last().run.distance, 0)
})

test('input held after a restart reaches the new Run', () => {
  const harness = gameHarness()

  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.last().phase, 'over')

  harness.game.start()
  harness.game.hold({ jump: false, duck: true })
  harness.frame(200_000)
  harness.frame(200_016)
  equal(harness.last().run.cat.pose, 'duck')
})

test('a mode set while running draws the state again without requesting another frame', () => {
  const harness = gameHarness()

  harness.game.fit(fit)
  harness.game.start()
  harness.frame(0)
  const requests = harness.requests()
  const drawn = harness.drawn.length
  const drawingCalls = harness.drawingCalls()

  harness.game.setMode(mode)
  equal(harness.requests(), requests)
  equal(harness.drawn.length, drawn + 1)
  ok(harness.drawingCalls() > drawingCalls)
  equal(harness.last().phase, 'running')
})

test('reset returns to the ready phase from game over or a running Run, with frames stopped and nothing held', () => {
  const harness = gameHarness()

  harness.game.start()
  runFrames(harness, 0, 120_000)
  equal(harness.last().phase, 'over')
  harness.game.reset()
  equal(harness.last().phase, 'ready')
  equal(harness.last().run.score, 0)
  equal(harness.last().run.distance, 0)
  equal(harness.hasFrame(), false)

  harness.game.start()
  harness.game.hold({ jump: true, duck: false })
  harness.frame(0)
  harness.game.reset()
  equal(harness.last().phase, 'ready')
  equal(harness.hasFrame(), false)
  equal(harness.saves(), 1)
  equal(harness.finished().length, 1)
  equal(harness.game.start(), true)
  harness.frame(0)
  harness.frame(16)
  equal(harness.last().run.cat.y, 0)
})

test('phase reports the phase of the last drawn state through ready, running, paused, over and reset', () => {
  const harness = gameHarness()

  equal(harness.game.phase(), 'ready')
  harness.game.start()
  equal(harness.game.phase(), 'running')
  runFrames(harness, 0, 300)
  harness.game.pause()
  equal(harness.game.phase(), 'paused')
  harness.game.start()
  runFrames(harness, 1000, 200_000)
  equal(harness.game.phase(), 'over')
  equal(harness.game.phase(), harness.last().phase)
  harness.game.reset()
  equal(harness.game.phase(), 'ready')
})

test('game over is recorded in Saved progress before the over state is published, which carries the result', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  harness.game.start()
  runFrames(harness, 0, 200_000)
  deepEqual(harness.phases(), ['ready', 'running', 'over'], 'one publish per phase, never per frame')
  const over = harness.published.at(-1)!
  const result = over.snapshot!.result!

  ok(result.score > 0)
  equal(result.score, over.snapshot!.state.run.score)
  equal(over.storedBest, result.best, 'stored by the time the over state is published')
})

test('leaving game over publishes no result', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  harness.game.start()
  runFrames(harness, 0, 200_000)
  ok(harness.lastPublished().result)
  harness.game.start()
  equal(harness.lastPublished().state.phase, 'running')
  equal(harness.lastPublished().result, null)

  runFrames(harness, 300_000, 500_000)
  ok(harness.lastPublished().result)
  harness.game.reset()
  equal(harness.lastPublished().state.phase, 'ready')
  equal(harness.lastPublished().result, null)
})

test('a finished Run is published with the text of the Obstacle that ended it, the next Run with none', () => {
  const harness = gameHarness()

  harness.game.start()
  runFrames(harness, 0, 200_000)
  const { state, result } = harness.lastPublished()

  equal(state.phase, 'over')
  equal(result!.ending, endingText(state.run))
  notEqual(result!.ending, 'game over', 'the text names an Obstacle')

  harness.game.start()
  equal(harness.lastPublished().state.phase, 'running')
  equal(harness.lastPublished().result, null)
})

test('every drawn state reaches the sound, frames between published phases included', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  harness.game.wakeSound()
  harness.game.start()
  harness.frame(0)
  harness.game.hold({ jump: true, duck: false })
  harness.frame(16)
  deepEqual(harness.soundCalls, ['active', 'play jump'])
  equal(harness.phases().at(-1), 'running', 'the jump frame published nothing')

  harness.game.hold({ jump: false, duck: false })
  runFrames(harness, 32, 200_032)
  equal(harness.soundCalls.at(-1), 'play crash')
})

test('nothing is painted before the first fit; a fit before any state is drawn only sizes the canvas', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  harness.game.start()
  harness.frame(0)
  equal(harness.drawingCalls(), 0)
  deepEqual(harness.phases(), ['ready', 'running'], 'states are published without a fit')

  harness.game.fit(fit)
  equal(harness.canvas.width, fit.width)
  equal(harness.canvas.height, fit.height)
  ok(harness.drawingCalls() > 0, 'the fit draws the current state')

  const fresh = gameHarness()

  fresh.game.fit(fit)
  equal(fresh.drawingCalls(), 0)
  deepEqual(fresh.phases(), [])
  equal(fresh.canvas.width, fit.width)
  fresh.game.setMode(mode)
  ok(fresh.drawingCalls() > 0)
})

test('a closed window pauses the Run and silences the sound', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  harness.game.wakeSound()
  harness.game.start()
  harness.frame(0)
  harness.game.hold({ jump: true, duck: false })
  harness.frame(16)
  harness.game.windowClosed()
  equal(harness.game.phase(), 'paused')
  equal(harness.lastPublished().state.phase, 'paused')
  deepEqual(harness.soundCalls.slice(-2), ['cut jump', 'asleep'])
})

test('after dispose no frame is pending and a change of the Sound setting reaches no audio', () => {
  const harness = gameHarness()

  harness.game.setMode(mode)
  harness.game.wakeSound()
  harness.game.start()
  harness.frame(0)
  ok(harness.hasFrame())
  harness.game.dispose()
  equal(harness.hasFrame(), false)
  const callsAtDispose = harness.soundCalls.length

  setSoundOn(false)
  setSoundOn(true)
  equal(harness.soundCalls.length, callsAtDispose)
})
