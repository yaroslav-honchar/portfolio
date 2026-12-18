import { useCaseDialog } from '@/components/CaseDialog'
import { useGameWindow } from '@/lib/gameWindow'
import { useSiteTheme } from '@/lib/theme'

import type { DeskActions } from '../model/DeskScene'

export const useDeskActions = () => {
  const { openProject, current } = useCaseDialog()
  const { openGame } = useGameWindow()
  const { toggle } = useSiteTheme()

  return (opener: HTMLElement): DeskActions => ({ openGame: () => openGame(opener), openCase: openProject, currentCase: current, toggleTheme: toggle })
}
