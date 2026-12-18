import { pixelWord } from '@/lib/pixel'

type PixelGlyphsProps = { text: string; pixel: number }

export const PixelGlyphs = ({ text, pixel }: PixelGlyphsProps) => {
  const { path, width, height } = pixelWord(text)

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} style={{ width: `calc(var(--k) * ${width * pixel}px)`, height: `calc(var(--k) * ${height * pixel}px)` }}>
      <path d={path} />
    </svg>
  )
}
