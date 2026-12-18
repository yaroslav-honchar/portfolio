import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { themeColor } from '@/lib/theme'

export const size = { width: 180, height: 180 }

export const contentType = 'image/png'

// The side of `icon.svg`'s viewBox, in art px.
const catArt = 16

// Whole image px per art px, so every pixel stays crisp; the cat is centred.
const catSide = catArt * Math.floor(size.width / catArt)

// iOS fills a transparent icon with black, so the cat of `icon.svg` sits on the site's dark background.
const AppleIcon = async () => {
  const cat = await readFile(join(process.cwd(), 'src/app/icon.svg'), 'base64')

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
        }}
      >
        <img src={`data:image/svg+xml;base64,${cat}`} width={catSide} height={catSide} alt="" />
      </div>
    ),
    size,
  )
}

export default AppleIcon
