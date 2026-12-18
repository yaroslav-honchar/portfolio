import type { TouchKey } from '../model/window/input'
import type { CssRect } from '../model/window/monitor'

import { landedFade } from '../constants/landedFade'
import { capturePointer } from '../utils/capturePointer'
import { place } from '../utils/place'
import { PixelGlyphs } from './PixelGlyphs'

const touchKeys = [
  { key: 'duck', name: 'Duck', arrow: '↓' },
  { key: 'jump', name: 'Jump', arrow: '↑' },
] as const satisfies readonly { key: TouchKey; name: string; arrow: string }[]

const touchKey = `absolute z-2 flex flex-col items-center justify-center gap-[calc(var(--k)*4px)] text-case-ink fill-current border-[length:calc(var(--k)*2px)] border-case-ink touch-none select-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] [&_svg]:[shape-rendering:crispEdges] focus-visible:outline-case-ink focus-visible:outline-offset-3 ${landedFade}`
const raised = 'pb-[calc(var(--k)*6px)] bg-case-light [box-shadow:inset_0_calc(var(--k)*-8px)_var(--case)]'
const pressed = 'pt-[calc(var(--k)*4px)] pb-[calc(var(--k)*2px)] bg-case [box-shadow:inset_0_calc(var(--k)*-3px)_var(--case-shade),inset_0_calc(var(--k)*3px)_var(--case-shade)]'
const inert = 'aria-disabled:p-0 aria-disabled:border-dashed aria-disabled:[box-shadow:none] aria-disabled:[&_svg]:opacity-45'

type TouchKeysProps = {
  rects: Record<TouchKey, CssRect>
  keysDown: Readonly<Record<TouchKey, boolean>>
  isInert: boolean
  onDown: (pointerId: number, key: TouchKey) => void
  onLifted: (pointerId: number, key: TouchKey, timeStamp: number) => void
  onLeft: (pointerId: number) => void
  onClicked: (key: TouchKey, timeStamp: number, detail: number) => void
}

export const TouchKeys = ({ rects, keysDown, isInert, onDown, onLifted, onLeft, onClicked }: TouchKeysProps) => (
  <>
    {touchKeys.map(({ key, name, arrow }) => (
      <button
        key={key}
        className={`${touchKey} ${keysDown[key] ? pressed : raised} ${inert}`}
        aria-label={name}
        aria-disabled={isInert || undefined}
        style={place(rects[key])}
        onPointerDown={(e) => {
          capturePointer(e)
          onDown(e.pointerId, key)
        }}
        onPointerUp={(e) => onLifted(e.pointerId, key, e.timeStamp)}
        onPointerCancel={(e) => onLifted(e.pointerId, key, e.timeStamp)}
        onPointerLeave={(e) => onLeft(e.pointerId)}
        onLostPointerCapture={(e) => onLeft(e.pointerId)}
        onClick={(e) => onClicked(key, e.timeStamp, e.detail)}
      >
        <PixelGlyphs text={arrow} pixel={3} />
        <PixelGlyphs text={key} pixel={1} />
      </button>
    ))}
  </>
)
