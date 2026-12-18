'use client'

import { useIsHydrated } from '@/hooks/useIsHydrated'
import { useSiteTheme } from '@/lib/theme'

import { BULB_HIT_BOX_STYLE, BULB_REST_FRAME, BULB_SHADOW, BULB_TONE_CLASS } from '../constants/themeBulb'
import { useBulbMotion } from '../hooks/useBulbMotion'
import { bulbPixel, bulbTones } from '../model/bulbArt'

const hitBox =
  'pointer-events-auto absolute top-(--hitTop) left-[calc(100%+var(--hitLeft))] w-(--hitWidth) h-(--hitHeight) touch-pan-y [-webkit-tap-highlight-color:transparent] focus-visible:-outline-offset-3 max-tablet:left-[calc(100%+var(--hitLeftTouch))] max-tablet:w-(--hitWidthTouch)'

const rig = 'absolute top-[calc(-1*var(--hitTop))] left-[calc(-1*var(--hitLeft))] size-0 max-tablet:left-[calc(-1*var(--hitLeftTouch))]'

export const ThemeBulb = () => {
  const { theme, toggle } = useSiteTheme()
  const isHydrated = useIsHydrated()

  const { pathRef, onClick, onPointerDown, onPointerMove, onPointerEnd } = useBulbMotion(theme, toggle)

  const isDark = isHydrated && theme === 'dark'
  const label = `Switch to ${isDark ? 'light' : 'dark'} theme`

  return (
    <button
      id="theme"
      className={hitBox}
      style={BULB_HIT_BOX_STYLE}
      aria-label={label}
      aria-describedby="themeState"
      title={label}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
    >
      <span id="themeState" className="srOnly">
        {isDark ? 'Dark theme is on' : 'Light theme is on'}
      </span>
      <span className={rig} aria-hidden="true">
        <svg
          className="absolute top-0 pointer-events-none overflow-visible [shape-rendering:crispEdges]"
          viewBox={`0 0 ${BULB_REST_FRAME.width} ${BULB_REST_FRAME.height}`}
          width={BULB_REST_FRAME.width * bulbPixel}
          height={BULB_REST_FRAME.height * bulbPixel}
          style={{ left: BULB_REST_FRAME.left, filter: BULB_SHADOW }}
        >
          {bulbTones.map((tone) => (
            <path key={tone} ref={pathRef(tone)} className={BULB_TONE_CLASS[tone]} d={BULB_REST_FRAME.paths[tone]} />
          ))}
        </svg>
      </span>
    </button>
  )
}
