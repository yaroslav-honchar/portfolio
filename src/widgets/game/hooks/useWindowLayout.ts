import { useLayoutEffect } from 'react'

import type { GameWindowController, WindowLayout } from '../model/window/GameWindowController'

export const useWindowLayout = (controller: GameWindowController, layout: WindowLayout) => {
  const { view, viewport } = layout

  // In the commit, so a press right after the render already sees it.
  useLayoutEffect(() => {
    controller.setLayout(layout)
  })

  useLayoutEffect(() => {
    controller.repaintLanded()
  }, [controller, view, viewport])
}
