import { useMemo } from 'react'

import type { DeskPicture, DeskSigns } from '../model/DeskScene'

import { SignQueue } from '../model/deskSigns'
import { browserClock } from '../utils/browserClock'
import { useRisingSigns } from './useRisingSigns'

export type DeskSignsController = DeskSigns & {
  show: (state: DeskPicture['signs']) => void
}

export const useSignRelease = () => {
  const [signsRef, risingSigns] = useRisingSigns()

  const signs = useMemo<DeskSignsController>(() => ({ ...risingSigns, queue: (deps) => new SignQueue({ ...deps, clock: browserClock }) }), [risingSigns])

  return [signsRef, signs] as const
}
