export type BackPop = 'close' | 'nothing'

// `history.back()` lands later, with a popstate: a push or a navigation before it would be undone.
export class BackEntry {
  #state: 'absent' | 'present' | 'leaving' = 'absent'
  #isOpenPending = false
  #waiting: (() => void)[] = []

  open() {
    if (this.#state === 'absent') this.#push()
    else if (this.#state === 'leaving') this.#isOpenPending = true
  }

  leave(then?: () => void) {
    if (this.#state === 'absent') {
      then?.()
      return
    }

    this.#isOpenPending = false
    if (then) this.#waiting.push(then)

    if (this.#state === 'present') {
      this.#state = 'leaving'
      history.back()
    }
  }

  popped(): BackPop {
    if (this.#state === 'present') {
      this.#state = 'absent'
      return 'close'
    }

    if (this.#state === 'leaving') {
      this.#state = 'absent'
      const settled = this.#waiting

      this.#waiting = []
      for (const then of settled) then()

      if (this.#isOpenPending) {
        this.#isOpenPending = false
        this.#push()
      }
    }

    return 'nothing'
  }

  #push() {
    // Next's router keeps its own state there.
    history.pushState(history.state, '')
    this.#state = 'present'
  }
}
