import type { CSSProperties } from 'react'

import { pixelWord } from '@/lib/pixel'
import { cn } from '@/utils/classNames'

import { GLYPH_CLASS, GLYPH_SHOWN_CLASS } from '../constants/signClasses'
import { signLooks, type SignKind } from '../model/deskSigns'

const kinds = Object.keys(signLooks) as SignKind[]

export const Glyphs = () => {
  return kinds.map((kind) => {
    const { path, width, height } = pixelWord(signLooks[kind].glyph)

    return (
      <svg key={kind} className={cn(kind, GLYPH_CLASS, GLYPH_SHOWN_CLASS[kind])} viewBox={`0 0 ${width} ${height}`} fill="currentColor" shapeRendering="crispEdges" style={{ '--w': width, '--h': height } as CSSProperties}>
        <path d={path} />
      </svg>
    )
  })
}
