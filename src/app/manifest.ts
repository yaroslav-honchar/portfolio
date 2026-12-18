import type { MetadataRoute } from 'next'

import { profile } from '@/content'
import { themeColor } from '@/lib/theme'

import { iconSize } from './bulbIcon'

const pngIcon = (src: string, side: number) => ({ src, sizes: `${side}x${side}`, type: 'image/png' })

const manifest = (): MetadataRoute.Manifest => ({
  name: profile.name,
  short_name: profile.name,
  start_url: '/',
  display: 'browser',
  background_color: themeColor.light,
  theme_color: themeColor.light,
  icons: [pngIcon('/icon', iconSize.tab), pngIcon('/icon1', iconSize.search), pngIcon('/apple-icon', iconSize.apple)],
})

export default manifest
