'use client'

import { useEffect } from 'react'

import { themeColor, useSiteTheme } from '@/lib/theme'

export const ThemeColorSync = () => {
  const { theme } = useSiteTheme()

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor[theme])
  }, [theme])

  return null
}
