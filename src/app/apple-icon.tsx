import { ImageResponse } from 'next/og'

import { themeColor } from '@/lib/theme'

import { BulbArt, bulbColor, glassCentre, iconSize, litBulbCrop } from './bulbIcon'

export const size = { width: iconSize.apple, height: iconSize.apple }

export const contentType = 'image/png'

const scale = 8

// iOS fills a transparent icon with black, so the bulb sits on the site's dark background.
const AppleIcon = () => {
  const glowAt = `50% ${(size.height - litBulbCrop.height * scale) / 2 + glassCentre(litBulbCrop) * scale}px`

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: themeColor.dark,
          backgroundImage: `radial-gradient(circle at ${glowAt}, ${bulbColor.glow} 0, transparent 70px)`,
        }}
      >
        <BulbArt crop={litBulbCrop} scale={scale} />
      </div>
    ),
    size,
  )
}

export default AppleIcon
