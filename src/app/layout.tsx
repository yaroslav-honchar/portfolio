import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { pageMeta } from '@/config/pageMeta'
import { getSiteUrl } from '@/config/site'
import { profile } from '@/content'
import { themeColor } from '@/lib/theme'
import { Providers } from '@/widgets/layout'

import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  ...pageMeta(profile),
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: themeColor.light },
    { media: '(prefers-color-scheme: dark)', color: themeColor.dark },
  ],
}

type RootLayoutProps = { children: ReactNode }

const RootLayout = ({ children }: RootLayoutProps) => {
  return (
    // `next-themes` sets the `dark` class before hydration.
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

export default RootLayout
