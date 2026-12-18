import { createAudioContext } from '@/lib/audio'

import { soundNotes, type Note, type SoundName } from './sound'

type Voice = { readonly oscillator: OscillatorNode; readonly gain: GainNode }

export class WebAudioOutput {
  readonly #context = createAudioContext()
  readonly #playing = new Set<Voice>()

  play(sound: SoundName) {
    if (this.#context.state === 'suspended') void this.#context.resume()
    for (const note of soundNotes[sound]) this.#playNote(note, this.#context.currentTime)
  }

  stopAll() {
    for (const { oscillator, gain } of this.#playing) {
      gain.disconnect()
      oscillator.stop()
    }

    this.#playing.clear()
  }

  setActive(isActive: boolean) {
    void (isActive ? this.#context.resume() : this.#context.suspend())
  }

  close() {
    void this.#context.close()
  }

  #playNote(note: Note, at: number) {
    const context = this.#context
    const start = at + note.start
    const end = start + note.duration
    const oscillator = context.createOscillator()
    const gain = context.createGain()

    oscillator.type = note.wave
    oscillator.frequency.setValueAtTime(note.from, start)
    oscillator.frequency.exponentialRampToValueAtTime(note.to, end)
    gain.gain.setValueAtTime(note.volume, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain).connect(context.destination)
    const voice = { oscillator, gain }

    this.#playing.add(voice)

    oscillator.onended = () => {
      this.#playing.delete(voice)
      gain.disconnect()
    }

    oscillator.start(start)
    oscillator.stop(end)
  }
}
