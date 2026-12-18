import { useEffect, useState, type RefObject } from 'react'

import { useCaseDialog } from '@/components/CaseDialog'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { createPlantSound, createTypingSound } from '@/lib/audio'
import { createPurrSession, createWebAudioPurr } from '@/lib/audio/purr'
import { useGameWindow } from '@/lib/gameWindow'
import { subscribeToHeroEvents } from '@/lib/heroEvents'
import { buildDesk, createCatPetting, deskHomeCamera, paintDesk } from '@/lib/pixel/desk'
import { useSiteTheme } from '@/lib/theme'

import type { DeskSignsController } from './useSignRelease'

import { DeskScene, type DeskHint, type DeskPicture, type DeskView } from '../model/DeskScene'
import { browserClock } from '../utils/browserClock'

export type DeskElements = {
  canvasRef: RefObject<HTMLCanvasElement | null>
  overCatRef: RefObject<HTMLDivElement | null>
}

type UseDeskSceneOptions = DeskElements & {
  signs: DeskSignsController
  onHint: (hint: DeskHint | null) => void
}

const DESK_VIEW: DeskView = {
  home: { yaw: deskHomeCamera.yaw, pitch: deskHomeCamera.pitch },
  yaw: [-1.04, 1.13],
  pitch: [0.18, 0.62],
}

const DESK_OVER_CAT_POINT = [-8.2, 57, 12] as const

const paintOnCanvas = ({ cat, state, camera, signs: signsState }: DeskPicture, { canvasRef, overCatRef }: DeskElements, signs: DeskSignsController) => {
  const canvas = canvasRef.current
  const ctx = canvas?.getContext('2d')

  if (!canvas || !ctx) return null
  const frame = paintDesk(buildDesk(cat, state), canvas.width, canvas.height, camera.yaw, camera.pitch, camera.zoom, camera.dy)

  ctx.putImageData(new ImageData(frame.pixels, canvas.width, canvas.height), 0, 0)
  const overCat = overCatRef.current

  if (overCat) {
    const [px, py] = frame.project(...DESK_OVER_CAT_POINT)

    overCat.style.left = (px / canvas.width) * 100 + '%'
    overCat.style.top = (py / canvas.height) * 100 + '%'
    signs.show(signsState)
  }

  return frame
}

export const useDeskScene = ({ canvasRef, overCatRef, signs, onHint }: UseDeskSceneOptions) => {
  const { dialogOpen } = useCaseDialog()
  const { gameOpen, registerDesk } = useGameWindow()
  const { theme } = useSiteTheme()
  const isReduced = useReducedMotion()

  // Keeps the first render's `signs` and `onHint`: both must be stable.
  const [scene] = useState(
    () =>
      new DeskScene({
        clock: browserClock,
        isPageHidden: () => document.hidden,
        view: DESK_VIEW,
        createPurr: () => createPurrSession({ createOutput: createWebAudioPurr, now: () => performance.now() }),
        createPlantSound,
        createTypingSound,
        createPetting: createCatPetting,
        signs,
        onHint,
      }),
  )

  useEffect(() => scene.setDialogOpen(dialogOpen || gameOpen), [scene, dialogOpen, gameOpen])

  useEffect(
    () =>
      registerDesk({
        pose: () => {
          const canvas = canvasRef.current!
          const { left, top, width, height } = canvas.getBoundingClientRect()

          return { camera: scene.camera(), canvas: { width: canvas.width, height: canvas.height }, rect: { left, top, width, height } }
        },
        setAway: (isAway) => {
          const visibility = isAway ? 'hidden' : ''

          if (canvasRef.current) canvasRef.current.style.visibility = visibility
          if (overCatRef.current) overCatRef.current.style.visibility = visibility
        },
      }),
    [registerDesk, scene, canvasRef, overCatRef],
  )

  useEffect(() => scene.setReducedMotion(isReduced), [scene, isReduced])

  useEffect(() => scene.setTheme(theme), [scene, theme])

  useEffect(() => subscribeToHeroEvents((event) => scene.react(event)), [scene])

  useEffect(() => {
    scene.start((picture) => paintOnCanvas(picture, { canvasRef, overCatRef }, signs))
    return () => scene.dispose()
  }, [scene, canvasRef, overCatRef, signs])

  return scene
}
