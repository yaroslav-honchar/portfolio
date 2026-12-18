'use client'

import { useRef, useState } from 'react'

import { Icon } from '@/ui/Icon'
import { IconButton } from '@/ui/IconButton'

import type { DeskHint } from '../model/DeskScene'

import { DESK_DEFAULT_HINT, DESK_FOCUS_HINT, DESK_FOCUS_HINT_SHORT, DESK_HINT_FACES, DESK_HINTS, DESK_LABEL, DESK_TOUCH_HINT } from '../constants/deskHints'
import { useDeskKeys } from '../hooks/useDeskKeys'
import { useDeskPointer } from '../hooks/useDeskPointer'
import { useDeskScene } from '../hooks/useDeskScene'
import { useDeskScroll } from '../hooks/useDeskScroll'
import { useSignRelease } from '../hooks/useSignRelease'
import { HoldRing } from './HoldRing'
import { RisingSigns } from './RisingSigns'

const SPARK = 'pointer-events-none absolute z-2 [&_.icon]:size-full'

const DESK_SPARK_CLASSES = [
  `${SPARK} top-[20%] left-[17%] w-[5%] text-sparkle animate-[twinkle_3s_steps(3)_infinite]`,
  `${SPARK} top-[38%] left-[10%] w-[2.6%] animate-[twinkle_3s_steps(3)_-.8s_infinite] text-ink`,
  `${SPARK} top-[34%] right-[13%] w-[4.7%] text-sparkle animate-[twinkle_3s_steps(3)_-1.6s_infinite]`,
  `${SPARK} top-[29%] right-[18%] w-[2.8%] animate-[twinkle_3s_steps(3)_-1.2s_infinite] text-ink`,
]

export const Desk = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const overCatRef = useRef<HTMLDivElement>(null)
  const [signsRef, signs] = useSignRelease()
  const [hint, setHint] = useState<DeskHint | null>(null)

  const face = hint && DESK_HINT_FACES[hint]

  const scene = useDeskScene({ canvasRef, overCatRef, signs, onHint: setHint })

  useDeskScroll(scene, { canvasRef })

  const { holdRing, ...pointer } = useDeskPointer(scene, canvasRef)

  const keys = useDeskKeys(scene)

  const resetView = () => scene.resetView()

  return (
    <div className="group/desk relative min-w-0 max-mobile:m-auto max-mobile:w-full max-mobile:max-w-[500px]">
      <div id="illustration" className="relative isolate -ml-[2%] w-[112%] max-mobile:-ml-[6%]">
        {DESK_SPARK_CLASSES.map((className) => (
          <span key={className} className={className}><Icon name="spark" /></span>
        ))}
        <div className="pointer-events-none absolute z-2 size-0 select-none" aria-hidden="true" ref={overCatRef}>
          <RisingSigns ref={signsRef} />
        </div>
        {holdRing && <HoldRing left={holdRing.left} top={holdRing.top} />}
        <canvas
          id="desk"
          ref={canvasRef}
          width={320}
          height={256}
          aria-label={DESK_LABEL}
          tabIndex={0}
          role="group"
          className="select-none [-webkit-touch-callout:none] outline-hidden"
          {...pointer}
          {...keys}
        />
      </div>
      <div className="absolute bottom-0 left-[6%] flex w-full items-center justify-center gap-[.4rem] font-mono text-[.82rem]/[normal] font-medium text-secondary desk-focus:text-note max-tablet:-bottom-3 max-tablet:text-[.75rem] max-mobile:static max-mobile:-mt-1.5">
        <IconButton id="reset" variant="bare" size="line-sm" className="hover:text-accent hover:[transform:translateY(-2px)] [&_.icon]:size-[1.4em]" title="Reset view" aria-label="Reset desk view" onClick={resetView}>
          <Icon name="rotate" />
        </IconButton>
        {face && <span className="[&_.icon]:h-4.5 [&_.icon]:w-5.5"><Icon name={face} /></span>}
        <span id="hint">
          <span aria-live="polite">{hint && DESK_HINTS[hint]}</span>
          {!hint && (
            <>
              <span className="desk-focus:hidden">
                <span className="[@media(hover:none)_and_(pointer:coarse)]:hidden">{DESK_DEFAULT_HINT}</span>
                <span className="hidden [@media(hover:none)_and_(pointer:coarse)]:inline">{DESK_TOUCH_HINT}</span>
              </span>
              <span className="hidden whitespace-nowrap desk-focus:inline">
                <span className="max-phone:hidden">{DESK_FOCUS_HINT}</span>
                <span className="hidden max-phone:inline">{DESK_FOCUS_HINT_SHORT}</span>
              </span>
            </>
          )}
        </span>
      </div>
    </div>
  )
}
