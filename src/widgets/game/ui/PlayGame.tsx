'use client'

import { useGameWindow } from '@/lib/gameWindow'

export const PlayGame = () => {
  const { openGame } = useGameWindow()

  return (
    <button type="button" onClick={(e) => openGame(e.currentTarget)}>
      Play
    </button>
  )
}
