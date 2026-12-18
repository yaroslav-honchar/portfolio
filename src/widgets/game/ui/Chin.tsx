import { PixelText } from '@/components/PixelText'
import { useSoundOn } from '@/hooks/useSoundOn'
import { Icon } from '@/ui/Icon'

import type { GameWindowController } from '../model/window/GameWindowController'
import type { ZoomedView } from '../model/window/monitor'

import { landedFade } from '../constants/landedFade'
import { place } from '../utils/place'

const chin =
  `absolute z-2 flex items-center justify-between gap-2 px-[calc(var(--k)*3px)] font-mono font-semibold text-[length:max(.92rem,calc(var(--k)*6px))]/[normal] text-case-ink ${landedFade}`
const chinTitle = 'flex [&_svg]:block [&_svg]:h-[max(22px,calc(var(--k)*11px))] [&_svg]:w-auto [&_svg]:[shape-rendering:crispEdges]'
const chinButton =
  'grid place-items-center size-[max(28px,calc(var(--k)*10px))] bg-case-light hover:bg-accent border-2 border-case-ink shadow-pixel-xs shadow-case-ink focus-visible:outline-case-ink focus-visible:outline-offset-3'

type ChinProps = {
  view: ZoomedView | null
  controller: Pick<GameWindowController, 'wakeSound' | 'requestClose'>
}

export const Chin = ({ view, controller }: ChinProps) => {
  const [isSoundOn, setSoundOn] = useSoundOn()

  const toggleSound = () => {
    // Inside the click, or the browser keeps the audio silent.
    setSoundOn(!isSoundOn)
    controller.wakeSound()
  }

  return (
    <div className={chin} style={view ? place(view.chin) : undefined}>
      <span id="gameTitle" className={chinTitle}>
        <PixelText text="game.exe" />
      </span>
      <div className="flex gap-2">
        <button
          aria-label="Sound"
          aria-pressed={isSoundOn}
          className={chinButton}
          // Keeps focus on the field: the next Space must jump, not toggle the sound.
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggleSound}
        >
          <Icon name={isSoundOn ? 'soundOn' : 'soundOff'} />
        </button>
        {!view?.phone && (
          <button aria-label="Close game" className={chinButton} onClick={() => controller.requestClose()}>
            <Icon name="close" />
          </button>
        )}
      </div>
    </div>
  )
}
