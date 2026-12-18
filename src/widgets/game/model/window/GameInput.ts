import type { Input } from '../field/core'
import type { GameControls } from '../field/Game'

import { keyButtons, tapClickMs, type Button, type TouchKey, type TouchKeysDown } from './input'

const scrollKeys = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

type GameInputOptions = {
  readonly isEnabled: () => boolean
  readonly onTouchKeys: (down: TouchKeysDown) => void
  readonly areTouchKeysInert: () => boolean
}

// `button` is null when the press started a Run: it then holds nothing until released.
type Press = {
  readonly button: Button | null
  readonly touchKey: TouchKey | null
}

export class GameInput {
  readonly #controls: () => GameControls | null
  readonly #isEnabled: () => boolean
  readonly #onTouchKeys: (down: TouchKeysDown) => void
  readonly #areTouchKeysInert: () => boolean
  readonly #presses = new Map<string, Press>()
  #touchKeysDown: TouchKeysDown = { jump: false, duck: false }
  // Event times, ms.
  readonly #lifts: Record<TouchKey, number> = { jump: -Infinity, duck: -Infinity }

  constructor(controls: () => GameControls | null, { isEnabled, onTouchKeys, areTouchKeysInert }: GameInputOptions) {
    this.#controls = controls
    this.#isEnabled = isEnabled
    this.#onTouchKeys = onTouchKeys
    this.#areTouchKeysInert = areTouchKeysInert
  }

  keyDown(key: string, isRepeat: boolean): boolean {
    const button = keyButtons[key]

    if (button && !isRepeat && !this.#presses.has(key)) this.#press(key, button, button === 'jump')
    return scrollKeys.has(key)
  }

  keyUp(key: string) {
    this.#release(key)
  }

  pointerDown(pointerId: number, y: number, height: number) {
    this.#press(pointerSource(pointerId), y < height / 2 ? 'jump' : 'duck', true)
  }

  touchKeyDown(pointerId: number, key: TouchKey) {
    this.#pressTouchKey(pointerSource(pointerId), key)
  }

  touchKeyUp(pointerId: number, key: TouchKey, time: number): () => void {
    this.#lifts[key] = time
    return () => this.#release(pointerSource(pointerId))
  }

  // `clickCount` is the event's `detail`: 0 for Enter, Space or a script.
  touchKeyClick(key: TouchKey, time: number, clickCount: number): (() => void) | null {
    const isTapOwn = clickCount > 0 && time - this.#lifts[key] < tapClickMs

    if (isTapOwn || this.#areTouchKeysInert()) return null
    const source = `click ${key}`

    this.#pressTouchKey(source, key)
    return () => this.#release(source)
  }

  pointerUp(pointerId: number) {
    this.#release(pointerSource(pointerId))
  }

  releaseAll() {
    if (!this.#presses.size) return
    this.#presses.clear()
    this.#controls()?.hold(this.#held())
    this.#reportTouchKeys()
  }

  releaseTouchKeys() {
    const sources = [...this.#presses].filter(([, { touchKey }]) => touchKey).map(([source]) => source)

    if (!sources.length) return
    for (const source of sources) this.#presses.delete(source)
    this.#controls()?.hold(this.#held())
    this.#reportTouchKeys()
  }

  #press(source: string, button: Button, startsRun: boolean, touchKey: TouchKey | null = null) {
    const game = this.#controls()

    if (!game || !this.#isEnabled()) return
    const hasStarted = startsRun && game.start()

    this.#presses.set(source, { button: hasStarted ? null : button, touchKey })
    game.hold(this.#held())
    this.#reportTouchKeys()
  }

  #release(source: string) {
    if (!this.#presses.delete(source)) return
    this.#controls()?.hold(this.#held())
    this.#reportTouchKeys()
  }

  #pressTouchKey(source: string, key: TouchKey) {
    if (!this.#areTouchKeysInert() && !this.#presses.has(source)) this.#press(source, key, key === 'jump', key)
  }

  #held(): Input {
    let jump = false
    let duck = false

    for (const { button } of this.#presses.values()) {
      if (button === 'jump') jump = true
      if (button === 'duck') duck = true
    }

    return { jump, duck }
  }

  #reportTouchKeys() {
    const down = { jump: false, duck: false }

    for (const { touchKey } of this.#presses.values()) if (touchKey) down[touchKey] = true
    if (down.jump === this.#touchKeysDown.jump && down.duck === this.#touchKeysDown.duck) return
    this.#touchKeysDown = down
    this.#onTouchKeys(down)
  }
}

const pointerSource = (pointerId: number) => `pointer ${pointerId}`
