import type { CSSProperties } from 'react'

import { pixelWord } from '@/lib/pixel'

type PixelTextProps = { text: string }

// `letters` is a hook: parents size the svg through `[&_.letters]`; `--art-height` is the word's height in art pixels.
export const PixelText = ({ text }: PixelTextProps) => {
  const { path, width, height } = pixelWord(text)

  return (
    <svg
      className="letters"
      viewBox={`0 0 ${width} ${height}`}
      style={{ aspectRatio: `${width}/${height}`, '--art-height': height } as CSSProperties}
      fill="currentColor"
      role="img"
      aria-label={text}
    >
      <path d={path} />
    </svg>
  )
}
