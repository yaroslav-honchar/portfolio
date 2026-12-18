import { useEffect, useLayoutEffect } from 'react'

import type { GameWindowElements } from './useGameWindowController'

type FieldFocusOptions = Pick<GameWindowElements, 'dialogRef' | 'stageRef'> & {
  isLanded: boolean
  areTouchKeysShown: boolean
}

export const useFieldFocus = ({ dialogRef, stageRef, isLanded, areTouchKeysShown }: FieldFocusOptions) => {
  // A Touch key that goes away while focused leaves focus on <body>.
  useLayoutEffect(() => {
    if (!areTouchKeysShown && dialogRef.current?.open && isLanded && document.activeElement === document.body) stageRef.current?.focus()
  }, [areTouchKeysShown, isLanded, dialogRef, stageRef])

  // Not the close button: a Space meant for the game would close the window.
  useEffect(() => {
    if (isLanded) stageRef.current?.focus()
  }, [isLanded, stageRef])
}
