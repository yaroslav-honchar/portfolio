import { ImageResponse } from 'next/og'

import { bulbCord, bulbFrame, bulbPixel, bulbReach, type BulbTone, bulbTones } from '@/widgets/layout'

// ImageResponse cannot read CSS variables: these copy the lit bulb's `--bulb-*` tokens of the light theme in `src/app/globals.css`.
const halo = '#ffd36b'

export const bulbColor = {
  glow: `${halo}b3`,
  tones: {
    halo,
    ray: '#ff9941',
    line: '#272437',
    metal: '#c9bcc9',
    metalShade: '#8f7f8f',
    glass: '#ffe18e',
    shine: '#fffdf3',
    filament: '#ff7545',
  } satisfies Record<BulbTone, string>,
}

// Art px of the rest frame: `left` from the cord's centre line, `top` from the cord's top.
export type Crop = { left: number; top: number; width: number; height: number }

// The glass with its halo, no cord and no rays.
export const glassCrop: Crop = { left: -7, top: bulbCord, width: 16, height: 16 }

// The glass, halo and rays.
export const litBulbCrop: Crop = { left: -10, top: bulbCord, width: 21, height: 19 }

// Art px down from the crop's top to the glass centre.
export const glassCentre = (crop: Crop) => bulbReach / bulbPixel - crop.top

type BulbArtProps = { crop: Crop; scale: number }

export const BulbArt = ({ crop, scale }: BulbArtProps) => {
  const frame = bulbFrame(0)
  const centre = (frame.width - 1) / 2

  return (
    <svg
      width={crop.width * scale}
      height={crop.height * scale}
      viewBox={`${centre + crop.left} ${crop.top} ${crop.width} ${crop.height}`}
      shapeRendering="crispEdges"
    >
      {bulbTones.map((tone) => (
        <path key={tone} fill={bulbColor.tones[tone]} d={frame.paths[tone]} />
      ))}
    </svg>
  )
}

// Square px: a tab, search results (a multiple of 48), the iOS home screen.
export const iconSize = { tab: 32, search: 48, apple: 180 }

// A whole number of image px per art px keeps every pixel crisp; a 2× or 3× icon also scales down to 16 px exactly.
export const bulbIcon = (size: number) => {
  const scale = size / glassCrop.width

  return new ImageResponse(<BulbArt crop={glassCrop} scale={scale} />, { width: size, height: size })
}
