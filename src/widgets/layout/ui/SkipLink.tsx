'use client'

import { sectionHref, sectionIds } from '@/config/sections'

export const SkipLink = () => {
  return (
    <a
      href={sectionHref(sectionIds.home)}
      className="fixed -top-25 left-4 z-10 p-4 bg-pad focus:top-[.6rem]"
      // The hash navigation already scrolls.
      onClick={() => document.getElementById(sectionIds.home)?.focus({ preventScroll: true })}
    >
      Skip to content
    </a>
  )
}
