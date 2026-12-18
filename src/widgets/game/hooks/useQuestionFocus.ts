import { useEffect, useRef } from 'react'

import type { GameWindowElements } from './useGameWindowController'

// The field is still inert as the visitor answers: it can take focus only after the next commit.
export const useQuestionFocus = (stageRef: GameWindowElements['stageRef'], isAsking: boolean) => {
  const keepPlayingRef = useRef<HTMLButtonElement>(null)
  const isStageNextRef = useRef(false)

  useEffect(() => {
    if (isAsking) keepPlayingRef.current?.focus()
    else if (isStageNextRef.current) stageRef.current?.focus()
    isStageNextRef.current = false
  }, [isAsking, stageRef])

  const focusStageAfterQuestion = () => {
    isStageNextRef.current = true
  }

  return [keepPlayingRef, focusStageAfterQuestion] as const
}
