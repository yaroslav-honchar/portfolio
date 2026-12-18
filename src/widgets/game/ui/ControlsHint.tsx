import type { HintLine } from '../model/window/controlsHint'

import { place } from '../utils/place'

const versions = {
  keys: '[@media(pointer:coarse)]:hidden [@media_not_all_and_(any-pointer:fine)]:hidden',
  touch: 'hidden [@media(pointer:coarse)]:block [@media_not_all_and_(any-pointer:fine)]:block',
  touchKeys: '',
} as const satisfies Record<string, string>

type ControlsHintProps = { hints: readonly { device: keyof typeof versions; lines: readonly HintLine[] }[] }

export const ControlsHint = ({ hints }: ControlsHintProps) => (
  <div aria-hidden="true">
    {hints.map(({ device, lines }) => (
      <div key={device} className={versions[device]}>
        {lines.map(({ text, glyphs, rect }) => (
          <svg key={text} className="absolute fill-screen-muted [shape-rendering:crispEdges] pointer-events-none" viewBox={`0 0 ${glyphs.width} ${glyphs.height}`} style={place(rect)}>
            <path d={glyphs.path} />
          </svg>
        ))}
      </div>
    ))}
  </div>
)
