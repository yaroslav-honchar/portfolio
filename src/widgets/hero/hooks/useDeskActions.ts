import { useCaseDialog } from '@/components/CaseDialog'
import { useGameWindow } from '@/lib/gameWindow'

import type { DeskActions } from '../model/DeskScene'

export const useDeskActions = () => {
  const { openProject, current } = useCaseDialog()
  const { openGame } = useGameWindow()

  return (opener: HTMLElement): DeskActions => ({ openGame: () => openGame(opener), openCase: openProject, currentCase: current })
}
