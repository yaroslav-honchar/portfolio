import type { CssRect, DeskSurface as DeskSurfaceLayout } from '../model/window/monitor'

import { landedFade } from '../constants/landedFade'
import { place } from '../utils/place'

const surface = `absolute z-0 bg-desk-wood ${landedFade}`
const part = 'absolute block'

type DeskSurfaceProps = { desk: DeskSurfaceLayout }

export const DeskSurface = ({ desk }: DeskSurfaceProps) => {
  const { rect } = desk
  const inside = (part: CssRect) => place({ ...part, left: part.left - rect.left, top: part.top - rect.top })

  return (
    <div className={surface} aria-hidden="true" style={place(rect)}>
      {desk.grain.map((streak) => (
        <i key={`${streak.left} ${streak.top}`} className={`${part} bg-desk-grain`} style={inside(streak)} />
      ))}
      <i className={`${part} bg-desk-grain border-t-[length:calc(var(--k)*1px)] border-t-desk-edge-light`} style={inside(desk.frontEdge)} />
      <i className={`${part} bg-desk-under`} style={inside(desk.underside)} />
    </div>
  )
}
