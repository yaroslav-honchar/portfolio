'use client'

import dynamic from 'next/dynamic'
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type SyntheticEvent } from 'react'

import { sectionHref, sectionIds, type SectionId } from '@/config/sections'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useGameWindow } from '@/lib/gameWindow'
import { Button } from '@/ui/Button'
import { Icon } from '@/ui/Icon'

import type { WindowKeyPress } from '../model/window/GameWindowController'
import type { YourStackPlacement } from './YourStack'

import { landedFade } from '../constants/landedFade'
import { screenPad } from '../constants/screenPad'
import { useFieldFocus } from '../hooks/useFieldFocus'
import { useGameWindowController } from '../hooks/useGameWindowController'
import { useOpenState } from '../hooks/useOpenState'
import { usePhoneView } from '../hooks/usePhoneView'
import { useQuestionFocus } from '../hooks/useQuestionFocus'
import { useStillPreview } from '../hooks/useStillPreview'
import { useViewport } from '../hooks/useViewport'
import { useWindowLayout } from '../hooks/useWindowLayout'
import { controlsHint, isControlsHintShown, placeControlsHint } from '../model/window/controlsHint'
import { touchKeysState } from '../model/window/input'
import { gameView, monitorStyle } from '../model/window/monitor'
import { capturePointer } from '../utils/capturePointer'
import { place } from '../utils/place'
import { Chin } from './Chin'
import { ClosingQuestion } from './ClosingQuestion'
import { ControlsHint } from './ControlsHint'
import { DeskSurface } from './DeskSurface'
import { TouchKeys } from './TouchKeys'

const GameField = dynamic(() => import('./GameField').then((module) => module.GameField), { ssr: false })
const YourStack = dynamic(() => import('./GameField').then((module) => module.YourStack), { ssr: false })

const stackSection = sectionIds.stack

const dialog =
  'fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none overflow-hidden border-0 rounded-none [box-shadow:none] bg-transparent text-case-ink open:block open:animate-none backdrop:bg-transparent backdrop:backdrop-filter-none focus:[outline:none]'
// The bracketed selector styles <html>: the page behind must not overscroll.
const phoneDialog = 'min-h-lvh touch-none select-none [-webkit-touch-callout:none] [html:has(&[open])]:overscroll-none'
const dim = 'absolute inset-0 z-0 opacity-0'
const zoomedDesk = 'absolute left-0 top-0 z-0 max-w-none cursor-default [image-rendering:pixelated] pointer-events-none'
const backArrow =
  'absolute z-4 grid place-items-center p-0 text-case-ink bg-case-light border-2 border-case-ink shadow-pixel-xs shadow-case-ink [&_svg]:size-6 focus-visible:outline-case-ink focus-visible:outline-offset-3'
const stage = `absolute z-1 touch-none select-none [-webkit-touch-callout:none] ${screenPad} focus-visible:outline-screen focus-visible:outline-offset-3 ${landedFade}`
const playAnywayButton = 'absolute inset-0 m-auto w-fit z-1'

const stackSpotBase = `absolute z-2 overflow-hidden ${screenPad} ${landedFade}`
const stackSpots = {
  glass: `${stackSpotBase} grid place-items-center bg-screen`,
  under: `${stackSpotBase} grid [align-items:start] justify-items-center pointer-events-none`,
  phone: `${stackSpotBase} flex flex-col items-center justify-items-center pointer-events-none`,
} as const satisfies Record<YourStackPlacement, string>

const fieldRect = (stage: HTMLElement) => (stage.querySelector('canvas') ?? stage).getBoundingClientRect()

const keyPress = ({ key, repeat, altKey, ctrlKey, metaKey, target }: KeyboardEvent): WindowKeyPress => {
  const element = target instanceof Element ? target : null

  return { key, isRepeat: repeat, hasModifier: altKey || ctrlKey || metaKey, isOnButton: !!element?.closest('button'), isOnLink: !!element?.closest('a') }
}

// Setting the current hash again does not scroll.
const showSection = (id: SectionId, section: HTMLElement | null) => {
  if (location.hash === sectionHref(id)) section?.scrollIntoView()
  else location.hash = sectionHref(id)
}

export const GameWindow = () => {
  const { gameOpen, returnFocusTo } = useGameWindow()
  const viewport = useViewport()
  const prefersReducedMotion = useReducedMotion()

  const dialogRef = useRef<HTMLDialogElement>(null)
  const deskRef = useRef<HTMLCanvasElement>(null)
  const dimRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const [controller, { isLanded, isAsking, result, touchKeysDown }] = useGameWindowController({ dialogRef, deskRef, dimRef, stageRef, stackRef })
  const [wasOpened, setWasOpened] = useState(false)
  const [isStill, endPreview] = useStillPreview(gameOpen, prefersReducedMotion)

  const view = useMemo(() => (viewport ? gameView(viewport) : null), [viewport])
  const phone = view?.phone ?? null
  const orientation = phone?.orientation ?? null
  const stackPlacement: YourStackPlacement = view?.isStackOnGlass ? 'glass' : phone ? 'phone' : 'under'
  const hintLines = view && isControlsHintShown({ isStill, isOver: result !== null, isAsking })
    ? (phone ? (['touchKeys'] as const) : (['keys', 'touch'] as const)).map((device) => ({ device, lines: placeControlsHint(view, controlsHint[device]) }))
    : null
  const { isShown: areTouchKeysShown, isInert: areTouchKeysInert, isLive: areTouchKeysLive } = touchKeysState({ orientation, isOver: result !== null, isStill })

  if (gameOpen && !wasOpened) setWasOpened(true)

  // The effects run in this order: the controller needs the new layout before the window opens.
  useWindowLayout(controller, { view, viewport, isInstant: prefersReducedMotion, isStill, areTouchKeysInert })
  usePhoneView(controller, orientation, areTouchKeysLive)
  const [keepPlayingRef, focusStageAfterQuestion] = useQuestionFocus(stageRef, isAsking)

  useFieldFocus({ dialogRef, stageRef, isLanded, areTouchKeysShown })
  useOpenState(controller, gameOpen, view !== null)

  const playAnyway = () => {
    endPreview()
    stageRef.current?.focus()
  }

  const keepPlaying = () => {
    focusStageAfterQuestion()
    controller.keepPlaying()
  }

  const followStackLink = () => {
    const section = document.getElementById(stackSection)

    if (section) returnFocusTo(section)
    controller.followStackLink(() => showSection(stackSection, section))
  }

  const cancel = (e: SyntheticEvent) => {
    e.preventDefault()
    controller.requestClose()
  }

  const pressKey = (e: KeyboardEvent) => {
    if (controller.keyDown(keyPress(e))) e.preventDefault()
  }

  const openMenu = (e: MouseEvent) => {
    if (phone) e.preventDefault()
  }

  // A click on the case would take focus from the stage and silence the game's keys.
  const keepFocus = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('button, a')) return
    e.preventDefault()
    if (isAsking) return
    stageRef.current?.focus()
  }

  const pressField = (e: PointerEvent<HTMLDivElement>) => {
    const field = fieldRect(e.currentTarget)

    if (controller.fieldPointerDown(e.pointerId, e.clientY - field.top, field.height, e.pointerType === 'mouse' && e.button !== 0)) capturePointer(e)
  }

  return (
    <dialog
      id="game"
      ref={dialogRef}
      aria-labelledby="gameTitle"
      className={[dialog, isLanded && 'landed', phone && phoneDialog].filter(Boolean).join(' ')}
      // Holds focus during the flights, while the controls are hidden.
      tabIndex={-1}
      // iOS unlocks audio only inside a touchend or click. Captured, to run before the press itself.
      onPointerDownCapture={controller.wakeSound}
      onClickCapture={controller.wakeSound}
      onTouchEndCapture={controller.wakeSound}
      onKeyDownCapture={controller.wakeSound}
      style={{ ...monitorStyle, '--k': view?.scale ?? 1 } as CSSProperties}
      onCancel={cancel}
      // The browser itself may close the dialog mid-flight, on a second Escape.
      onClose={() => controller.dialogClosed()}
      onKeyDown={pressKey}
      onKeyUp={(e) => controller.keyUp(e.key)}
      onContextMenu={openMenu}
      onMouseDown={keepFocus}
    >
      <div className={`${dim} ${phone ? 'bg-bg' : 'bg-dim'}`} ref={dimRef} aria-hidden="true" onClick={(e) => controller.clickBackdrop(e.clientX, e.clientY)} />
      <canvas className={zoomedDesk} ref={deskRef} aria-hidden="true" />
      {phone?.desk && <DeskSurface desk={phone.desk} />}
      {phone && (
        <button className={backArrow} aria-label="Close the game" style={place(phone.back)} onClick={() => controller.requestClose()}>
          <Icon name="back" />
        </button>
      )}
      <div
        className={stage}
        ref={stageRef}
        style={view ? place(view.glass) : undefined}
        tabIndex={0}
        role="group"
        aria-label={
          isStill
            ? 'Pixel runner game, still preview: press Play anyway to start'
            : phone
              ? 'Pixel runner game: the Jump key starts and jumps, hold it to jump higher; the Duck key ducks'
              : 'Pixel runner game: Space or Up arrow starts and jumps, Down arrow ducks; tap the upper half to jump, the lower half to duck'
        }
        inert={isAsking}
        onPointerDown={pressField}
        onPointerUp={(e) => controller.pointerUp(e.pointerId)}
        onPointerCancel={(e) => controller.pointerUp(e.pointerId)}
        onLostPointerCapture={(e) => controller.pointerUp(e.pointerId)}
      >
        {wasOpened && view && <GameField view={view} isOpen={isLanded} isStill={isStill} controller={controller} />}
        {isStill && (
          <Button variant="primary" size="sm" className={playAnywayButton} onClick={playAnyway}>
            Play anyway
          </Button>
        )}
        {hintLines && <ControlsHint hints={hintLines} />}
      </div>
      {phone && areTouchKeysShown && (
        <TouchKeys
          rects={phone.keys}
          keysDown={touchKeysDown}
          isInert={areTouchKeysInert}
          onDown={(id, key) => controller.touchKeyDown(id, key)}
          onLifted={(id, key, time) => controller.touchKeyLifted(id, key, time)}
          onLeft={(id) => controller.touchKeyLeft(id)}
          onClicked={(key, time, count) => controller.touchKeyClicked(key, time, count)}
        />
      )}
      {isAsking && view && (
        <ClosingQuestion rect={view.glass} keepPlayingRef={keepPlayingRef} onClose={() => controller.requestClose()} onKeepPlaying={keepPlaying} />
      )}
      {result && view && (
        <div ref={stackRef} className={stackSpots[stackPlacement]} style={place(view.stack)}>
          <YourStack
            result={result}
            stackHref={sectionHref(stackSection)}
            placement={stackPlacement}
            logoScale={view.isStackOnGlass ? view.scale : undefined}
            onFollowLink={followStackLink}
            onPlayAgain={() => controller.playAgain()}
          />
        </div>
      )}
      <Chin view={view} controller={controller} />
    </dialog>
  )
}
