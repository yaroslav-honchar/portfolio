import type { MetadataRoute } from 'next'

import { profile } from '@/content'
import { themeColor } from '@/lib/theme'

const manifest = (): MetadataRoute.Manifest => ({
  name: profile.name,
  short_name: profile.name,
  start_url: '/',
  display: 'browser',
  background_color: themeColor.light,
  theme_color: themeColor.light,
  icons: [
    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
  ],
})

export default manifest
