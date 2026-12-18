'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { GameWindowController } from '../model/window/GameWindowController'

import { fieldPixels, promptLines } from '../model/field/draw'
import { Game, type GameSnapshot } from '../model/field/Game'
import { stackSummary } from '../model/field/yourStack'
import { placeField, type ZoomedView } from '../model/window/monitor'

// Exported here to ship in the field's chunk: it must show at game over without a fetch.
export { YourStack } from './YourStack'

const fieldCanvas = 'block max-w-none cursor-default [image-rendering:pixelated]'

type GameFieldProps = {
  view: ZoomedView
  isOpen: boolean
  isStill: boolean
  controller: Pick<GameWindowController, 'attachGame'>
}

export const GameField = ({
  view,
  isOpen,
  isStill,
  controller,
}: GameFieldProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)
  // The state, not its text: a turn into the Phone view changes the words.
  const [announced, setAnnounced] = useState<GameSnapshot | null>(null)

  const hasTouchKeys = view.phone !== null
  const placement = useMemo(() => placeField(view, fieldPixels), [view])
  const announcement = announced ? [...promptLines(announced.state, hasTouchKeys), ...(announced.result ? [stackSummary(announced.result)] : [])].join('. ') : ''

  useLayoutEffect(() => {
    const context = canvasRef.current!.getContext('2d')

    if (!context) return
    const game = new Game(context)

    const publish = () => setAnnounced(game.snapshot())

    const onVisibility = () => {
      if (document.hidden) game.pause()
    }

    const unsubscribe = game.subscribe(publish)

    gameRef.current = game
    controller.attachGame(game)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      controller.attachGame(null)
      unsubscribe()
      game.dispose()
      gameRef.current = null
    }
  }, [controller])

  useLayoutEffect(() => {
    gameRef.current?.fit(placement.fit)
  }, [placement])

  useEffect(() => {
    gameRef.current?.setMode({ isStill, hasTouchKeys })
  }, [isStill, hasTouchKeys])

  useEffect(() => {
    if (!isOpen) gameRef.current?.windowClosed()
  }, [isOpen])

  return (
    <div className="absolute" style={{ left: placement.offset.left, top: placement.offset.top }}>
      <canvas
        className={fieldCanvas}
        // `tests/build/export.test.ts` finds the field by this attribute.
        data-game-field=""
        ref={canvasRef}
        width={fieldPixels.width}
        height={fieldPixels.height}
        style={{ width: placement.offset.width, height: placement.offset.height }}
        aria-hidden="true"
      />
      <p className="srOnly" aria-live="polite">
        {isStill ? '' : announcement}
      </p>
    </div>
  )
}
