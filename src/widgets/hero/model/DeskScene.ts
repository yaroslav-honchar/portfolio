import type { CaseSlug } from '@/content'
import type { PlantSound, ShortSound } from '@/lib/audio'
import type { PurrSession } from '@/lib/audio/purr'
import type { HeroEvent } from '@/lib/heroEvents'
import type { Theme } from '@/lib/theme'

import { caseList } from '@/content'
import { canClockPause, catPose, DeskRole, type CatPetting, type CatPose, type DeskCamera, type DeskFrame, type DeskState, type Face } from '@/lib/pixel/desk'

import { coffeeRushAt, coffeeRushChanges, coffeeRushMs } from './coffeeRush'
import { plantSway, plantWiggleMs } from './deskPlant'
import { deskReaction } from './deskReaction'
import { isCatInView, signOf, type Release, type SignClock, type SignKind, type SignQueueDeps } from './deskSigns'

export type DeskClock = SignClock & {
  every: (callback: () => void, ms: number) => () => void
  nextFrame: (callback: () => void) => () => void
}

export type DeskView = {
  home: { yaw: number; pitch: number }
  yaw: readonly [number, number]
  pitch: readonly [number, number]
}

export type DeskPicture = {
  cat: CatPose
  state: DeskState
  camera: DeskCamera
  signs: { isInView: boolean; sign: SignKind | null; isStill: boolean }
}

export type DeskSigns = {
  queue: (deps: Omit<SignQueueDeps, 'clock'>) => { update(): void; stop(): void }
  rise: (release: Release) => void
  clearRises: () => void
}

export type DeskHint = 'computer' | 'mouse' | 'plant' | 'mug' | 'cat' | 'keyboard' | 'purr' | 'sprout' | 'coffee' | 'viewReset'

export type DeskActions = {
  openGame: () => void
  openCase: (slug: CaseSlug) => void
  currentCase: CaseSlug
}

export type DeskSceneDeps = {
  clock: DeskClock
  isPageHidden: () => boolean
  view: DeskView
  createPurr: () => PurrSession
  createPlantSound: () => PlantSound
  createTypingSound: () => ShortSound
  createPetting: () => CatPetting
  signs: DeskSigns
  onHint: (hint: DeskHint | null) => void
}

export type DeskPainter = (picture: DeskPicture) => DeskFrame | null

export type DeskPointer = { id: number; x: number; y: number }

type Drag = DeskPointer & { yaw: number; pitch: number; part: number; at: number; isTouch: boolean; hasTurned: boolean; wasHeld: boolean }

export const deskHoldMs = 300

const tickMs = 165
const firstKeyId = 10
const dragThreshold = 6

const hoverHints: Record<number, DeskHint> = {
  [DeskRole.Computer]: 'computer',
  [DeskRole.Mouse]: 'mouse',
  [DeskRole.Plant]: 'plant',
  [DeskRole.Mug]: 'mug',
  [DeskRole.Cat]: 'cat',
}

const caseKeys = new Map(caseList.map(({ slug }, index) => [String(index + 1), slug]))

const isKeyboard = (part: number) => part === DeskRole.Keyboard || part >= firstKeyId

const hoverHint = (part: number) => (isKeyboard(part) ? 'keyboard' : hoverHints[part])

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.max(low, Math.min(high, value))

export class DeskScene {
  #yaw: number
  #pitch: number
  #zoom = 1
  #face: Face = 'smile'
  #key = -1
  #rushMs: number | null = null
  #cancelRush: (() => void) | null = null
  #drag: Drag | null = null
  #frame: DeskFrame | null = null
  #activeTime = 0
  #isVisible = true
  #scrollAmount = 0
  #isReduced = false
  #isDialogOpen = false
  #theme: Theme = 'light'
  readonly #petting: CatPetting
  #plantClickAt = -Infinity
  #plantSwayDrawn = 0
  #purr: PurrSession | null = null
  #plantSound: PlantSound | null = null
  #typingSound: ShortSound | null = null
  #paint: DeskPainter | null = null
  #signs: ReturnType<DeskSigns['queue']> | null = null
  readonly #timers = new Set<() => void>()
  #cancelFace: (() => void) | null = null
  #cancelHint: (() => void) | null = null
  #cancelCat: (() => void) | null = null
  #cancelDraw: (() => void) | null = null
  #cancelPlantFrame: (() => void) | null = null
  #stopClock: (() => void) | null = null

  readonly #deps: DeskSceneDeps

  constructor(deps: DeskSceneDeps) {
    this.#deps = deps
    this.#petting = deps.createPetting()
    this.#yaw = deps.view.home.yaw
    this.#pitch = deps.view.home.pitch
  }

  start(paint: DeskPainter) {
    const { clock, createPurr, createPlantSound, createTypingSound, signs } = this.#deps

    this.#paint = paint
    this.#purr = createPurr()
    this.#plantSound = createPlantSound()
    this.#typingSound = createTypingSound()
    this.#signs ??= signs.queue({
      signAt: (now) => signOf(this.#catAt(now)),
      onRelease: (release) => {
        if (!this.#isReduced) signs.rise(release)
      },
    })
    this.#signs.update()
    this.#stopClock = clock.every(() => this.#tick(), tickMs)
    this.#requestDraw()
  }

  dispose() {
    this.#stopClock?.()
    this.#stopClock = null
    for (const cancel of this.#timers) cancel()
    this.#cancelDraw?.()
    this.#cancelDraw = null
    this.#cancelPlantFrame?.()
    this.#cancelPlantFrame = null
    this.#rushMs = null
    this.#cancelRush = null
    this.#signs?.stop()
    this.#purr?.dispose()
    this.#purr = null
    this.#plantSound?.dispose()
    this.#plantSound = null
    this.#typingSound?.dispose()
    this.#typingSound = null
    this.#paint = null
  }

  camera(): DeskCamera {
    const tilt = this.#isReduced ? 0 : this.#scrollAmount

    return { yaw: this.#yaw * (1 - tilt * 0.78), pitch: this.#pitch * (1 - tilt * 0.52), zoom: this.#zoom * (1 + tilt * 0.16), dx: 0, dy: tilt * 2 }
  }

  setReducedMotion(isReduced: boolean) {
    this.#isReduced = isReduced
    // Rises cut short by reduced motion never end: they would restart when it is turned off.
    this.#deps.signs.clearRises()
    this.#requestDraw()
  }

  setDialogOpen(isOpen: boolean) {
    this.#isDialogOpen = isOpen
  }

  setVisible(isVisible: boolean) {
    this.#isVisible = isVisible
    if (isVisible) this.#requestDraw()
  }

  scrolled(bounds: { top: number; height: number }, viewportWidth: number) {
    const next = viewportWidth < 736 ? 0 : Math.min(1, Math.max(0, (105 - bounds.top) / (bounds.height * 0.64)))

    if (next === this.#scrollAmount) return
    this.#scrollAmount = next
    if (this.#isVisible) this.#requestDraw()
  }

  setTheme(theme: Theme) {
    if (theme === this.#theme) return
    this.#theme = theme
    this.#petting.themeChanged()
    this.#cancelCat?.()
    this.#requestDraw()
    this.#signs?.update()
  }

  react(event: HeroEvent) {
    const { face, ms } = deskReaction(event)

    this.#flash(face, ms)
  }

  partAt(x: number, y: number, { width, height }: { width: number; height: number }) {
    return this.#frame && x >= 0 && y >= 0 && x < width && y < height ? this.#frame.ids[x + y * width] : 0
  }

  get isDragging() {
    return this.#drag !== null
  }

  get isHeld() {
    const drag = this.#drag

    if (!drag) return false
    return drag.wasHeld || (drag.isTouch && !drag.hasTurned && this.#deps.clock.now() - drag.at >= deskHoldMs)
  }

  grab({ isTouch, ...pointer }: DeskPointer & { isTouch: boolean }, part: number) {
    this.#drag = { ...pointer, yaw: this.#yaw, pitch: this.#pitch, part, at: this.#deps.clock.now(), isTouch, hasTurned: false, wasHeld: false }
  }

  dragTo({ id, x, y }: DeskPointer) {
    const drag = this.#drag

    if (!drag || id !== drag.id) return false
    const dx = x - drag.x
    const dy = y - drag.y

    if (!drag.hasTurned && Math.hypot(dx, dy) < dragThreshold) return false
    drag.wasHeld = this.isHeld
    drag.hasTurned = true
    this.#yaw = clamp(drag.yaw - dx * 0.009, this.#deps.view.yaw)
    this.#pitch = clamp(drag.pitch + dy * 0.005, this.#deps.view.pitch)
    this.#requestDraw()
    return true
  }

  release(id: number) {
    const drag = this.#drag

    if (!drag || drag.id !== id) return null
    const isTap = !drag.hasTurned && !this.isHeld

    this.#drag = null
    return { part: drag.part, isTap }
  }

  activate(part: number, actions: DeskActions) {
    if (part === DeskRole.Cat) {
      this.#petCat()
      this.#hint('purr')
    } else if (isKeyboard(part)) {
      this.#lightKey(part)
      actions.openCase(actions.currentCase)
    } else if (part === DeskRole.Plant) {
      this.#hint('sprout')
      this.#wigglePlant()
      this.#plantSound?.play()
    } else if (part === DeskRole.Mug) {
      this.#startRush()
    } else if (part === DeskRole.Computer) {
      actions.openGame()
    } else if (part === DeskRole.Mouse) {
      this.resetView()
    }
  }

  hover(part: number) {
    const isRushOnMug = part === DeskRole.Mug && this.#isRushing

    if (part && !isRushOnMug) this.#hint(hoverHint(part), 1400)
  }

  press(key: string, actions: DeskActions) {
    switch (key) {
      case 'Enter':
      case ' ':
        actions.openGame()
        break
      case 'ArrowLeft':
        this.#yaw = clamp(this.#yaw - 0.12, this.#deps.view.yaw)
        break
      case 'ArrowRight':
        this.#yaw = clamp(this.#yaw + 0.12, this.#deps.view.yaw)
        break
      case 'ArrowUp':
        this.#pitch = clamp(this.#pitch + 0.07, this.#deps.view.pitch)
        break
      case 'ArrowDown':
        this.#pitch = clamp(this.#pitch - 0.07, this.#deps.view.pitch)
        break
      case 'Home':
        this.resetView()
        break

      default: {
        const slug = caseKeys.get(key)

        if (!slug) return false
        actions.openCase(slug)
      }
    }

    this.#requestDraw()
    return true
  }

  resetView() {
    const { home } = this.#deps.view

    this.#yaw = home.yaw
    this.#pitch = home.pitch
    this.#zoom = 1
    this.#key = -1
    this.#flash('smile')
    this.#hint('viewReset', 900)
  }

  #tick() {
    const isPaused = !this.#isVisible || this.#isDialogOpen || this.#isReduced || this.#deps.isPageHidden() || this.#drag !== null

    if (isPaused && canClockPause(this.#activeTime)) return
    this.#activeTime += tickMs
    this.#requestDraw()
  }

  #requestDraw() {
    this.#cancelDraw ??= this.#deps.clock.nextFrame(() => this.#draw())
  }

  #draw() {
    this.#cancelDraw = null
    if (!this.#paint) return
    const camera = this.camera()
    const now = this.#deps.clock.now()
    const { isPurring, pose } = this.#catAt(now)

    this.#plantSwayDrawn = this.#isReduced ? 0 : plantSway(now - this.#plantClickAt)
    const rush = this.#rushMs === null ? null : coffeeRushAt(this.#rushMs)
    const state = {
      face: rush?.face ?? this.#face,
      time: this.#isReduced ? 0 : this.#activeTime,
      activeKey: rush && rush.key >= 0 ? rush.key : this.#key,
      plantSway: this.#plantSwayDrawn,
      steam: rush?.steam ?? [],
      code: rush?.code ?? null,
    }
    const isInView = isCatInView({ yaw: camera.yaw, zoom: this.#zoom, scrollAmount: this.#isReduced ? 0 : this.#scrollAmount })
    const frame = this.#paint({ cat: pose, state, camera, signs: { isInView, sign: signOf({ pose, isPurring }), isStill: this.#isReduced } })

    if (frame) this.#frame = frame
  }

  #catAt(now: number) {
    const isPurring = now < (this.#purr?.endsAt() ?? -Infinity)

    return { isPurring, pose: catPose(this.#theme, this.#isReduced ? 0 : this.#activeTime, this.#isReduced, this.#petting.isPetted(isPurring)) }
  }

  #flash(face: Face, ms = 1700) {
    this.#face = face
    this.#cancelFace?.()
    this.#cancelFace = this.#later(() => {
      this.#face = 'smile'
      this.#requestDraw()
    }, ms)
    this.#requestDraw()
  }

  #hint(hint: DeskHint, ms = 2600) {
    this.#cancelHint?.()
    this.#deps.onHint(hint)
    this.#cancelHint = this.#later(() => this.#deps.onHint(null), ms)
  }

  #petCat() {
    if (!this.#purr) return
    this.#purr.click()
    this.#petting.pet()
    this.#signs?.update()
    this.#cancelCat?.()

    // A timer may fire early: re-arm, or the smile sticks.
    const followSession = () => {
      this.#requestDraw()
      const left = (this.#purr?.endsAt() ?? -Infinity) - this.#deps.clock.now()

      if (left >= 0) this.#cancelCat = this.#later(followSession, left + 1)
    }

    followSession()
  }

  #lightKey(part: number) {
    if (part >= firstKeyId) this.#key = part - firstKeyId
    this.#requestDraw()
    this.#later(() => {
      this.#key = -1
      this.#requestDraw()
    }, 240)
  }

  // The monitor's part; the steam's tail after it does not count.
  get #isRushing() {
    return this.#rushMs !== null && this.#rushMs < coffeeRushMs
  }

  // A click during the monitor's part is ignored; one during the steam's tail starts a new rush.
  // Each change is timed from the start, so the keys keep in step with the typing recording.
  #startRush() {
    if (this.#isRushing) return
    const { clock } = this.#deps
    const startedAt = clock.now()

    this.#hint('coffee', coffeeRushMs)
    this.#typingSound?.play()
    this.#cancelRush?.()

    const show = (change: number) => {
      const at = coffeeRushChanges[change]
      const next = coffeeRushChanges[change + 1]

      this.#rushMs = coffeeRushAt(at) ? at : null
      this.#requestDraw()
      this.#cancelRush = this.#rushMs === null || next === undefined ? null : this.#later(() => show(change + 1), Math.max(0, startedAt + next - clock.now()))
    }

    show(0)
  }

  #wigglePlant() {
    if (this.#isReduced) return
    const { clock } = this.#deps

    this.#plantClickAt = clock.now()
    this.#cancelPlantFrame?.()

    const step = () => {
      if (this.#isReduced) {
        this.#cancelPlantFrame = null
        return
      }

      const now = clock.now()

      if (plantSway(now - this.#plantClickAt) !== this.#plantSwayDrawn) this.#requestDraw()
      this.#cancelPlantFrame = now - this.#plantClickAt < plantWiggleMs ? clock.nextFrame(step) : null
    }

    step()
  }

  #later(callback: () => void, ms: number) {
    const cancelTimer = this.#deps.clock.schedule(() => {
      this.#timers.delete(cancel)
      callback()
    }, ms)

    const cancel = () => {
      cancelTimer()
      this.#timers.delete(cancel)
    }

    this.#timers.add(cancel)
    return cancel
  }
}
