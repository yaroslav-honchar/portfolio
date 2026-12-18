'use client'

import type { ReactNode } from 'react'

import { ThemeProvider } from 'next-themes'

import { defaultTheme, themes, themeStorageKey } from './theme'

type SiteThemeProviderProps = { children: ReactNode }

export const SiteThemeProvider = ({ children }: SiteThemeProviderProps) => {
  return (
    <ThemeProvider
      attribute="class"
      storageKey={themeStorageKey}
      themes={themes}
      defaultTheme={defaultTheme}
      enableSystem={false}
      enableColorScheme={false}
    >
      {children}
    </ThemeProvider>
  )
}
