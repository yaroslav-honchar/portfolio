import { useMemo, useRef } from 'react'

import { signStyle, type Release, type SignKind } from '../model/deskSigns'

export const useRisingSigns = () => {
  const ref = useRef<HTMLDivElement>(null)

  const controller = useMemo(
    () => ({
      rise: (release: Release) => {
        const sign = ref.current && pooledSigns(ref.current)[release.slot]

        if (!sign) return
        sign.dataset.kind = release.kind
        for (const [name, value] of Object.entries(signStyle(release))) sign.style.setProperty(name, value)
        sign.classList.remove('rising')
        // Flush the style, or the animation does not restart.
        sign.getBoundingClientRect()
        sign.classList.add('rising')
      },
      clearRises: () => {
        if (ref.current) for (const sign of pooledSigns(ref.current)) sign.classList.remove('rising')
      },
      show: ({ isInView, sign, isStill }: { isInView: boolean; sign: SignKind | null; isStill: boolean }) => {
        const signs = ref.current

        if (!signs) return
        signs.style.visibility = isInView ? '' : 'hidden'
        const still = signs.querySelector<HTMLElement>('.still')!

        still.hidden = !isStill || !sign
        if (sign) still.dataset.kind = sign
      },
    }),
    [],
  )

  return [ref, controller] as const
}

const pooledSigns = (signs: HTMLElement) => [...signs.querySelectorAll<HTMLElement>('.sign:not(.still)')]
