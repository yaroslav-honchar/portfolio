import { useEffect } from 'react'

import type { GameWindowController } from '../model/window/GameWindowController'
import type { PhoneLayout } from '../model/window/monitor'

export const usePhoneView = (controller: GameWindowController, orientation: PhoneLayout['orientation'] | null, areTouchKeysLive: boolean) => {
  const isPhoneView = orientation !== null

  useEffect(() => {
    if (isPhoneView) controller.phoneViewShown()
  }, [isPhoneView, controller])

  useEffect(() => {
    if (orientation) controller.turned()
  }, [orientation, controller])

  // A finger on a key that goes away never reports its lift.
  useEffect(() => {
    controller.releaseTouchKeys()
  }, [areTouchKeysLive, orientation, controller])
}
