import type { DeskHoldRing } from '../hooks/useDeskPointer'

import { deskHoldMs } from '../model/DeskScene'

const ringSize = 12
const ringCenter = (ringSize - 1) / 2

const cells = Array.from({ length: ringSize * ringSize }, (_, index) => ({ x: index % ringSize, y: Math.floor(index / ringSize) })).filter(({ x, y }) => {
  const distance = Math.hypot(x - ringCenter, y - ringCenter)

  return distance >= 4.6 && distance < 5.9
})

const turnOf = ({ x, y }: { x: number; y: number }) => (Math.atan2(x - ringCenter, ringCenter - y) / (2 * Math.PI) + 1) % 1

const RING_CELLS = cells.map((cell) => ({ ...cell, fillMs: Math.round(turnOf(cell) * deskHoldMs) }))

export const HoldRing = ({ left, top }: DeskHoldRing) => (
  <svg
    className="pointer-events-none absolute z-2 size-15 -translate-x-1/2 -translate-y-1/2 animate-[holdShow_120ms_steps(1,end)_both] text-accent drop-shadow-[1px_1px_0_var(--color-border)]"
    style={{ left: `${left}%`, top: `${top}%` }}
    viewBox={`0 0 ${ringSize} ${ringSize}`}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {RING_CELLS.map(({ x, y, fillMs }) => (
      <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" fill="currentColor" className="animate-[holdFill_0s_steps(1,end)_both]" style={{ animationDuration: `${fillMs}ms` }} />
    ))}
  </svg>
)
