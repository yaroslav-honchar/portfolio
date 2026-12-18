import { ImageResponse } from 'next/og'

import { profile } from '@/content'
import { type Box, consoleColor, consoleLayout, roleLine, shareDesk } from '@/lib/pixel/share'
import { themeColor } from '@/lib/theme'
import { sparkPath, sparkSize } from '@/ui/Icon'

import { shareColor } from './shareColor'

export const size = { width: 1200, height: 630 }

export const contentType = 'image/png'

const role = roleLine(profile.title)

export const alt = `${profile.name}, ${role}: a pixel computer seen from the front, its screen a green console printing the name and role`

// Image px of each spark's centre, and image px per art px: the orange ones twice the cream ones, as beside the hero's desk.
const sparks = [
  { x: 973, y: 133, scale: 2, color: shareColor.sparkle },
  { x: 1009, y: 209, scale: 1, color: shareColor.ink },
  { x: 209, y: 309, scale: 1, color: shareColor.ink },
  { x: 173, y: 233, scale: 2, color: shareColor.sparkle },
]

const ShareImage = () => {
  const desk = shareDesk()
  const deskLeft = (size.width - desk.width) / 2
  const deskTop = Math.round((size.height - desk.height) / 2)

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: themeColor.dark }}>
        <DotGrid />
        {sparks.map(({ x, y, scale, color }) => (
          <svg
            key={`${x} ${y}`}
            width={sparkSize * scale}
            height={sparkSize * scale}
            viewBox={`0 0 ${sparkSize} ${sparkSize}`}
            shapeRendering="crispEdges"
            style={{ position: 'absolute', left: x - Math.floor((sparkSize * scale) / 2), top: y - Math.floor((sparkSize * scale) / 2) }}
          >
            <path fill={color} d={sparkPath} />
          </svg>
        ))}
        <img src={desk.image} alt="" width={desk.width} height={desk.height} style={{ position: 'absolute', left: deskLeft, top: deskTop }} />
        <Console glass={{ ...desk.glass, left: deskLeft + desk.glass.left, top: deskTop + desk.glass.top }} />
      </div>
    ),
    size,
  )
}

// The page's 2 px dots every 16 px; next/og draws no radial gradient this small.
const DotGrid = () => (
  <svg width={size.width} height={size.height} style={{ position: 'absolute', left: 0, top: 0 }}>
    <defs>
      <pattern id="dots" width={16} height={16} patternUnits="userSpaceOnUse">
        <rect x={7} y={7} width={2} height={2} fill={shareColor.dots} />
      </pattern>
    </defs>
    <rect width={size.width} height={size.height} fill="url(#dots)" />
  </svg>
)

type ConsoleProps = { glass: Box }

// Drawn over the monitor's glass: scanlines under green pixel text with a soft glow.
const Console = ({ glass }: ConsoleProps) => {
  const { lines, cursor } = consoleLayout(glass, profile.name, role)

  return (
    <svg width={glass.width} height={glass.height} style={{ position: 'absolute', left: glass.left, top: glass.top }}>
      <defs>
        <pattern id="scanlines" width={glass.width} height={4} patternUnits="userSpaceOnUse">
          <rect y={3} width={glass.width} height={1} fill={consoleColor.scanline} />
        </pattern>
        <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={4} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width={glass.width} height={glass.height} fill={consoleColor.glass} />
      <rect width={glass.width} height={glass.height} fill="url(#scanlines)" />
      <g filter="url(#glow)" fill={consoleColor.text} shapeRendering="crispEdges">
        {lines.map(({ path, left, top, scale }) => (
          <path key={`${top}`} d={path} transform={`translate(${left} ${top}) scale(${scale})`} />
        ))}
        <rect x={cursor.left} y={cursor.top} width={cursor.width} height={cursor.height} />
      </g>
    </svg>
  )
}

export default ShareImage
