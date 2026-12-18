import type { ReactNode } from 'react'

import { SiteThemeProvider } from '@/lib/theme'

import { ThemeColorSync } from './ThemeColorSync'

type ProvidersProps = { children: ReactNode }

export const Providers = ({ children }: ProvidersProps) => {
  return (
    <SiteThemeProvider>
      <ThemeColorSync />
      {children}
    </SiteThemeProvider>
  )
}
