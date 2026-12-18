import { useEffect } from 'react'

import type { DeskScene } from '../model/DeskScene'
import type { DeskElements } from './useDeskScene'

export const useDeskScroll = (scene: DeskScene, { canvasRef }: Pick<DeskElements, 'canvasRef'>) => {
  useEffect(() => {
    const canvas = canvasRef.current!
    const observer = new IntersectionObserver((entries) => scene.setVisible(entries[0].isIntersecting))
    const onScroll = () => scene.scrolled(canvas.getBoundingClientRect(), innerWidth)

    observer.observe(canvas)
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    onScroll()

    return () => {
      observer.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [scene, canvasRef])
}
