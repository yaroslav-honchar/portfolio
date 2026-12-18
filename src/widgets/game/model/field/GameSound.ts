import { isSoundOn, subscribeToSound } from '@/lib/sound'

import type { GameState } from './Game'

import { soundsBetween } from './sound'
import { WebAudioOutput } from './WebAudioOutput'

export class GameSound {
  readonly #unsubscribe: () => void
  #output: WebAudioOutput | null = null
  #isOn = isSoundOn()
  // Followed while off too, so turning it on mid-Run plays nothing stale.
  #previous: GameState | null = null

  constructor() {
    this.#unsubscribe = subscribeToSound(() => this.#setOn(isSoundOn()))
  }

  // Call only inside a user gesture, or the browser keeps the audio silent.
  wake() {
    if (!this.#isOn) return
    this.#output ??= new WebAudioOutput()
    this.#output.setActive(true)
  }

  follow(state: GameState) {
    const sounds = this.#previous && this.#isOn ? soundsBetween(this.#previous, state) : []

    this.#previous = state
    for (const sound of sounds) this.#output?.play(sound)
  }

  silence() {
    this.#output?.stopAll()
    this.#output?.setActive(false)
  }

  dispose() {
    this.#unsubscribe()
    this.#output?.close()
    this.#output = null
    this.#isOn = false
  }

  // Never makes the output: the change may come outside a gesture.
  #setOn(next: boolean) {
    if (next === this.#isOn) return
    this.#isOn = next
    if (!next) this.#output?.stopAll()
    this.#output?.setActive(next)
  }
}
