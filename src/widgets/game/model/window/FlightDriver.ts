import { closedFlight, closeFlight, openFlight, stepFlight, type Flight, type FlightEnd } from './flight'

type FlightHooks = {
  paint(flight: Flight): void
  setDeskAway(isAway: boolean): void
  landed(): void
  closed(): void
}

export class FlightDriver {
  readonly #hooks: FlightHooks
  #flight: Flight = closedFlight
  #frame = 0
  #after: (() => void) | null = null

  constructor(hooks: FlightHooks) {
    this.#hooks = hooks
  }

  flight(): Flight {
    return this.#flight
  }

  open(end: FlightEnd, isInstant: boolean) {
    if (this.#flight.phase === 'open' || this.#flight.phase === 'opening') return
    if (this.#flight.phase === 'closed') this.#hooks.setDeskAway(true)
    this.#after = null
    this.#flight = openFlight(this.#flight, end, isInstant)
    this.#run()
  }

  close(end: FlightEnd, isInstant: boolean, after?: () => void) {
    if (this.#flight.phase === 'closed') return

    if (this.#flight.phase === 'closing') {
      if (after) this.#after = after
      return
    }

    this.#after = after ?? null
    this.#flight = closeFlight(this.#flight, end, isInstant)
    this.#run()
  }

  dispose() {
    cancelAnimationFrame(this.#frame)
    this.#after = null
    if (this.#flight.phase !== 'closed') this.#hooks.setDeskAway(false)
    this.#flight = closedFlight
  }

  #isFlying() {
    return this.#flight.phase === 'opening' || this.#flight.phase === 'closing'
  }

  #settle() {
    if (this.#flight.phase === 'open') {
      this.#hooks.paint(this.#flight)
      this.#hooks.landed()
    } else if (this.#flight.phase === 'closed') {
      const then = this.#after

      this.#after = null
      this.#hooks.setDeskAway(false)
      this.#hooks.closed()
      then?.()
    }
  }

  #run() {
    cancelAnimationFrame(this.#frame)
    if (!this.#isFlying()) return this.#settle()
    this.#hooks.paint(this.#flight)
    let last = performance.now()

    const tick = (now: number) => {
      this.#flight = stepFlight(this.#flight, (now - last) / 1000)
      last = now
      if (!this.#isFlying()) return this.#settle()
      this.#hooks.paint(this.#flight)
      this.#frame = requestAnimationFrame(tick)
    }

    this.#frame = requestAnimationFrame(tick)
  }
}
