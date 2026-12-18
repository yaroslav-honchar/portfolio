'use client'

import { useTheme } from 'next-themes'

import type { Theme } from './theme'

// `theme` is the shown one (the stored choice, else the device's) from the first render, unlike the prerendered markup:
// markup that shows it must wait for `useIsHydrated`.
export const useSiteTheme = () => {
  const { resolvedTheme, setTheme } = useTheme()

  const theme: Theme = resolvedTheme === 'dark' ? 'dark' : 'light'

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'

    // Stored, so it wins over the device from now on.
    setTheme(next)
    return next
  }

  return { theme, toggle }
}
