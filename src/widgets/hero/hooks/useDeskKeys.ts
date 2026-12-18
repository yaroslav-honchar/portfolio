import type { KeyboardEvent } from 'react'

import type { DeskScene } from '../model/DeskScene'

import { useDeskActions } from './useDeskActions'

export const useDeskKeys = (scene: DeskScene) => {
  const actionsFor = useDeskActions()

  const showFocus = (e: KeyboardEvent<HTMLCanvasElement>) => {
    delete e.currentTarget.dataset.press
  }

  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    showFocus(e)
    if (scene.press(e.key, actionsFor(e.currentTarget))) e.preventDefault()
  }

  return { onKeyDown, onKeyUp: showFocus }
}
