import { useState } from 'react'

import { choosePlay, initialStillPreview, isStillPreview, syncStillPreview } from '../model/window/stillPreview'

export const useStillPreview = (gameOpen: boolean, prefersReducedMotion: boolean) => {
  const [stored, setStored] = useState(initialStillPreview)

  const current = syncStillPreview(stored, gameOpen, prefersReducedMotion)

  if (current !== stored) setStored(current)

  const endPreview = () => setStored(choosePlay(current))

  return [isStillPreview(current), endPreview] as const
}
