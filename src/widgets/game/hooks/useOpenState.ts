import { useEffect } from 'react'

import type { GameWindowController } from '../model/window/GameWindowController'

export const useOpenState = (controller: GameWindowController, gameOpen: boolean, isMeasured: boolean) => {
  // `isMeasured` only runs this again: the window may be asked to open before the view is known.
  useEffect(() => {
    if (!controller.followOpen(gameOpen)) return

    // A key held while the window loses focus never reports its release.
    const releaseAll = () => controller.releaseAll()

    const onVisibility = () => {
      if (document.hidden) releaseAll()
    }

    window.addEventListener('blur', releaseAll)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.removeEventListener('blur', releaseAll)
      document.removeEventListener('visibilitychange', onVisibility)
      releaseAll()
    }
  }, [gameOpen, isMeasured, controller])
}
