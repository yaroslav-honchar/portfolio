'use client'

import { useEffect } from 'react'

import { themeColor, useSiteTheme } from '@/lib/theme'

export const ThemeColorSync = () => {
  const { theme } = useSiteTheme()

  useEffect(() => {
    // One meta per device theme (`src/app/layout.tsx`); a stored choice may differ from the device.
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute('content', themeColor[theme])
  }, [theme])

  return null
}
