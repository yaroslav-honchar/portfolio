import { screenPalette } from '../window/monitor'
import { createRun, stepRun, type Input, type Run } from './core'
import { drawField, endingText, type FieldFit } from './draw'
import { GameSound } from './GameSound'
import { logoSprite } from './logos'
import { readBest, recordRun, type RunResult } from './savedProgress'

export type Phase = 'ready' | 'running' | 'paused' | 'over'

export type GameState = {
  readonly phase: Phase
  readonly run: Run
  // Saved progress's best when the Run began; 0 is none.
  readonly best: number
}

export type GameResult = RunResult & { readonly ending: string }

// `state` is the one that began the newest phase, not the current frame's.
export type GameSnapshot = {
  readonly state: GameState
  readonly result: GameResult | null
}

export type FieldMode = {
  readonly isStill: boolean
  readonly hasTouchKeys: boolean
}

export type GameControls = {
  // False while a Run is running: the press is then a jump.
  start(): boolean
  hold(input: Input): void
}

export const maxFrameSeconds = 0.1

const nothingHeld: Input = { jump: false, duck: false }

export class Game implements GameControls {
  readonly #context: CanvasRenderingContext2D
  readonly #sound = new GameSound()
  readonly #listeners = new Set<() => void>()
  #state: GameState
  #snapshot: GameSnapshot | null = null
  #input = nothingHeld
  #frame: number | null = null
  #lastTime: number | null = null
  #scale = 0
  #mode: FieldMode = { isStill: false, hasTouchKeys: false }

  constructor(context: CanvasRenderingContext2D) {
    this.#context = context
    this.#state = { phase: 'ready', run: createRun(0), best: readBest() }
  }

  start() {
    if (this.#state.phase === 'running') return false
    const next: GameState =
      this.#state.phase === 'paused' ? { ...this.#state, phase: 'running' } : { phase: 'running', run: createRun(Math.floor(Math.random() * 2 ** 32)), best: readBest() }

    this.#input = nothingHeld
    // The wait on the game-over screen must not count.
    this.#lastTime = null
    this.#show(next)
    this.#frame = requestAnimationFrame(this.#onFrame)
    return true
  }

  hold(input: Input) {
    this.#input = input
  }

  phase() {
    return this.#state.phase
  }

  pause() {
    if (this.#state.phase !== 'running') return
    this.#stopFrames()
    // A key held while the tab hides never reports its release.
    this.#input = nothingHeld
    this.#show({ ...this.#state, phase: 'paused' })
  }

  reset() {
    this.#stopFrames()
    this.#input = nothingHeld
    this.#show({ phase: 'ready', run: createRun(0), best: readBest() })
  }

  wakeSound() {
    this.#sound.wake()
  }

  fit({ width, height, scale }: FieldFit) {
    const { canvas } = this.#context

    if (canvas.width === width && canvas.height === height && this.#scale === scale) return
    this.#scale = scale
    canvas.width = width
    canvas.height = height
    if (this.#snapshot) this.#draw()
  }

  setMode(mode: FieldMode) {
    this.#mode = mode
    this.#show(this.#state)
  }

  windowClosed() {
    this.pause()
    this.#sound.silence()
  }

  snapshot() {
    return this.#snapshot
  }

  subscribe(listener: () => void) {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  dispose() {
    this.#stopFrames()
    this.#sound.dispose()
  }

  #onFrame = (time: number) => {
    this.#frame = null
    const elapsed = this.#lastTime === null ? 0 : Math.min(maxFrameSeconds, (time - this.#lastTime) / 1000)

    this.#lastTime = time
    const run = stepRun(this.#state.run, this.#input, elapsed)

    this.#show({ ...this.#state, phase: run.isOver ? 'over' : 'running', run }, run.isOver ? { ...recordRun(run), ending: endingText(run) } : null)
    if (this.#state.phase === 'running') this.#frame = requestAnimationFrame(this.#onFrame)
  }

  #stopFrames() {
    if (this.#frame !== null) cancelAnimationFrame(this.#frame)
    this.#frame = null
    this.#lastTime = null
  }

  #show(state: GameState, result: GameResult | null = null) {
    this.#state = state
    this.#sound.follow(state)
    this.#draw()
    if (state.phase === this.#snapshot?.state.phase) return
    this.#snapshot = { state, result }
    for (const listener of this.#listeners) listener()
  }

  #draw() {
    if (this.#scale) drawField(this.#context, this.#state, screenPalette, this.#scale, logoSprite, this.#mode.isStill, this.#mode.hasTouchKeys)
  }
}
