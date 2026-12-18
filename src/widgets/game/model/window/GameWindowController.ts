import type { DeskAnchor } from '@/lib/gameWindow'

import type { Game, GameResult, GameSnapshot } from '../field/Game'
import type { Viewport, ZoomedView } from './monitor'
import type { ZoomedDeskElements } from './ZoomedDesk'

import { backdropClick } from './backdrop'
import { BackEntry } from './BackEntry'
import { flightEnd, flightFrame, type Flight } from './flight'
import { FlightDriver } from './FlightDriver'
import { GameInput } from './GameInput'
import { shortPressMs, type TouchKey, type TouchKeysDown } from './input'
import { windowKeyAction } from './windowKeys'
import { ZoomedDesk } from './ZoomedDesk'

// Import the game only as types: the first page load must not pull it.
export type WindowGame = Pick<Game, 'start' | 'hold' | 'phase' | 'pause' | 'reset' | 'wakeSound' | 'subscribe' | 'snapshot'>

export type WindowPage = {
  showDialog(): void
  closeDialog(): void
  focusDialog(): void
  leaveStack(): void
  deskAnchor(): DeskAnchor | null
  closed(): void
}

export type WindowLayout = {
  readonly view: ZoomedView | null
  readonly viewport: Viewport | null
  readonly isInstant: boolean
  readonly isStill: boolean
  readonly areTouchKeysInert: boolean
}

export type WindowSnapshot = {
  readonly isLanded: boolean
  readonly isAsking: boolean
  readonly result: GameResult | null
  readonly touchKeysDown: TouchKeysDown
}

export type WindowKeyPress = {
  readonly key: string
  readonly isRepeat: boolean
  readonly hasModifier: boolean
  readonly isOnButton: boolean
  readonly isOnLink: boolean
}

const initialSnapshot: WindowSnapshot = { isLanded: false, isAsking: false, result: null, touchKeysDown: { jump: false, duck: false } }

const unmounted: WindowPage = {
  showDialog: () => {},
  closeDialog: () => {},
  focusDialog: () => {},
  leaveStack: () => {},
  deskAnchor: () => null,
  closed: () => {},
}

const unmeasured: WindowLayout = { view: null, viewport: null, isInstant: false, isStill: false, areTouchKeysInert: false }

// Made while the page prerenders: the constructor must touch no browser API.
export class GameWindowController {
  readonly #flight = new FlightDriver({
    paint: (current) => this.#paint(current),
    setDeskAway: (isAway) => this.#page.deskAnchor()?.setAway(isAway),
    landed: () => this.#update({ isLanded: true }),
    closed: () => this.#page.closeDialog(),
  })
  readonly #backEntry = new BackEntry()
  readonly #input = new GameInput(() => this.#game, {
    isEnabled: () => this.#flight.flight().phase === 'open',
    onTouchKeys: (touchKeysDown) => this.#update({ touchKeysDown }),
    // The game is over a frame before Your stack shows: a press in between would skip it.
    areTouchKeysInert: () => this.#layout.areTouchKeysInert || this.#game?.phase() === 'over',
  })
  readonly #desk = new ZoomedDesk()
  readonly #listeners = new Set<() => void>()
  #page = unmounted
  #snapshot = initialSnapshot
  #layout = unmeasured
  #game: WindowGame | null = null
  #stopFollowingGame = () => {}

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)

    return () => {
      this.#listeners.delete(listener)
    }
  }

  snapshot = () => this.#snapshot

  connect(page: WindowPage, desk: ZoomedDeskElements) {
    this.#page = page
    this.#desk.mount(desk)
  }

  setLayout(layout: WindowLayout) {
    this.#layout = layout
  }

  attachGame(game: WindowGame | null) {
    this.#stopFollowingGame()
    this.#game = game
    this.#stopFollowingGame = game?.subscribe(() => this.#showResult(game.snapshot())) ?? (() => {})
  }

  followOpen(isOpen: boolean): boolean {
    if (!isOpen) {
      this.#page.closeDialog()
      return false
    }

    const { view, viewport, isInstant } = this.#layout

    if (!view || !viewport) return false
    const end = flightEnd(this.#page.deskAnchor()?.pose() ?? null, view, viewport)

    this.#page.showDialog()
    this.#flight.open(end, isInstant)
    if (view.phone) this.#backEntry.open()
    return true
  }

  requestClose(after?: () => void) {
    const { view, viewport, isInstant } = this.#layout

    if (!view || !viewport || this.#flight.flight().phase === 'closed') return
    this.#update({ isAsking: false })
    // At once; `after` waits below for the removal, or the pending back would undo its navigation.
    this.#backEntry.leave()

    if (this.#flight.flight().phase !== 'closing') {
      this.#input.releaseAll()
      this.#update({ isLanded: false })
      this.#page.focusDialog()
    }

    this.#flight.close(flightEnd(this.#page.deskAnchor()?.pose() ?? null, view, viewport), isInstant, after && (() => this.#backEntry.leave(after)))
  }

  dialogClosed() {
    this.#flight.dispose()
    this.#backEntry.leave()
    this.#update({ isLanded: false, isAsking: false })
    this.#page.closed()
  }

  clickBackdrop(x: number, y: number) {
    const { view, isStill } = this.#layout

    if (view?.phone) return
    if (!this.#snapshot.isLanded || !this.#desk.isBackdropAt(x, y)) return
    const action = backdropClick({ phase: this.#game?.phase() ?? null, isStill, isAsking: this.#snapshot.isAsking })

    if (action === 'close') this.requestClose()
    if (action !== 'ask') return
    this.#game?.pause()
    this.#input.releaseAll()
    this.#update({ isAsking: true })
  }

  keepPlaying() {
    this.#update({ isAsking: false })
  }

  playAgain() {
    this.#game?.start()
  }

  followStackLink(navigate: () => void) {
    this.#game?.reset()
    this.requestClose(navigate)
  }

  popped() {
    if (this.#backEntry.popped() === 'close') this.requestClose()
  }

  phoneViewShown() {
    const { phase } = this.#flight.flight()

    if (phase === 'open' || phase === 'opening') this.#backEntry.open()
  }

  turned() {
    this.#game?.pause()
    this.#input.releaseAll()
  }

  releaseAll() {
    this.#input.releaseAll()
  }

  releaseTouchKeys() {
    this.#input.releaseTouchKeys()
  }

  repaintLanded() {
    const current = this.#flight.flight()

    if (current.phase === 'open') this.#paint(current)
  }

  wakeSound = () => {
    this.#game?.wakeSound()
  }

  keyDown({ key, isRepeat, hasModifier, isOnButton, isOnLink }: WindowKeyPress): boolean {
    const { isStill } = this.#layout
    const { isLanded, isAsking } = this.#snapshot
    const action = windowKeyAction({ key, hasModifier, isLanded, isOnButton, isOnLink, isStill, isAsking })

    if (action === 'close') this.requestClose()
    if (action === 'game') return this.#input.keyDown(key, isRepeat)
    return action !== 'pass'
  }

  keyUp(key: string) {
    this.#input.keyUp(key)
  }

  fieldPointerDown(pointerId: number, y: number, height: number, isOtherButton: boolean): boolean {
    const { view, isStill } = this.#layout

    if (view?.phone || isStill || isOtherButton) return false
    if (this.#game?.phase() === 'over') return false
    this.#input.pointerDown(pointerId, y, height)
    return true
  }

  pointerUp(pointerId: number) {
    this.#input.pointerUp(pointerId)
  }

  touchKeyDown(pointerId: number, key: TouchKey) {
    this.#input.touchKeyDown(pointerId, key)
  }

  // A frame later, so the game sees even the quickest tap.
  touchKeyLifted(pointerId: number, key: TouchKey, time: number) {
    requestAnimationFrame(this.#input.touchKeyUp(pointerId, key, time))
  }

  touchKeyLeft(pointerId: number) {
    requestAnimationFrame(() => this.#input.pointerUp(pointerId))
  }

  touchKeyClicked(key: TouchKey, time: number, clickCount: number) {
    const release = this.#input.touchKeyClick(key, time, clickCount)

    if (release) setTimeout(release, shortPressMs)
  }

  dispose() {
    this.#flight.dispose()
  }

  #paint(current: Flight) {
    const { view, viewport } = this.#layout

    if (view && viewport) this.#desk.paint(flightFrame(current, view, viewport))
  }

  #showResult(game: GameSnapshot | null) {
    const result = game?.result ?? null

    if (result === this.#snapshot.result) return
    if (!result) this.#page.leaveStack()
    this.#update({ result })
  }

  #update(change: Partial<WindowSnapshot>) {
    const next = { ...this.#snapshot, ...change }
    const isSame = (Object.keys(next) as (keyof WindowSnapshot)[]).every((key) => next[key] === this.#snapshot[key])

    if (isSame) return
    this.#snapshot = next
    for (const listener of this.#listeners) listener()
  }
}
