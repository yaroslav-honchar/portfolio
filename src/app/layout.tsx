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
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23ff7848' d='M1 1h3v2h2v1h4V3h2V1h3v13H1z'/%3E%3Cpath fill='%23262038' d='M3 7h2v3H3zm8 0h2v3h-2zm-4 3h2v2H7z'/%3E%3C/svg%3E",
  },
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
