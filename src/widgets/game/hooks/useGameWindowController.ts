import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type RefObject } from 'react'

import { useGameWindow } from '@/lib/gameWindow'
import { showModal } from '@/ui/Dialog'

import { GameWindowController } from '../model/window/GameWindowController'

export type GameWindowElements = {
  readonly dialogRef: RefObject<HTMLDialogElement | null>
  readonly deskRef: RefObject<HTMLCanvasElement | null>
  readonly dimRef: RefObject<HTMLDivElement | null>
  readonly stageRef: RefObject<HTMLDivElement | null>
  readonly stackRef: RefObject<HTMLDivElement | null>
}

// The popstate listener must outlive a close: the pop of the removed history entry arrives after it.
export const useGameWindowController = ({ dialogRef, deskRef, dimRef, stageRef, stackRef }: GameWindowElements) => {
  const { gameClosed, deskAnchor } = useGameWindow()

  const [controller] = useState(() => new GameWindowController())

  const snapshot = useSyncExternalStore(controller.subscribe, controller.snapshot, controller.snapshot)

  useLayoutEffect(() => {
    controller.connect(
      {
        showDialog: () => {
          const dialog = dialogRef.current!

          showModal(dialog)
          dialog.focus()
        },
        closeDialog: () => {
          if (dialogRef.current?.open) dialogRef.current.close()
        },
        focusDialog: () => dialogRef.current?.focus(),
        leaveStack: () => {
          if (stackRef.current?.contains(document.activeElement)) stageRef.current?.focus()
        },
        deskAnchor,
        closed: gameClosed,
      },
      { canvas: deskRef.current!, dim: dimRef.current! },
    )
  }, [controller, dialogRef, deskRef, dimRef, stageRef, stackRef, deskAnchor, gameClosed])

  useEffect(() => {
    const onPop = () => controller.popped()

    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [controller])

  useEffect(() => () => controller.dispose(), [controller])

  return [controller, snapshot] as const
}
