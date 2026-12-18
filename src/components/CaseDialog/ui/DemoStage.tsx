import type { ComponentType } from 'react'

import type { CaseSlug } from '@/content'

import { useReducedMotion } from '@/hooks/useReducedMotion'
import { Button } from '@/ui/Button'
import { Icon } from '@/ui/Icon'
import { cn } from '@/utils/classNames'

import { CASE_ARTWORK_BACKGROUND, type CasePresentation, type DemoKind } from '../constants/casePresentation'
import { useReplay } from '../hooks/useReplay'
import { AuctionDemo } from './AuctionDemo'
import { LocalizationDemo } from './LocalizationDemo'
import { PaymentDemo } from './PaymentDemo'
import { PerformanceDemo } from './PerformanceDemo'
import { TemplateDemo } from './TemplateDemo'
import { VoiceDemo } from './VoiceDemo'

type DemoStageProps = {
  slug: CaseSlug
  look: CasePresentation
  playing: boolean
}

const demos: Record<DemoKind, ComponentType<{ reduce: boolean }>> = {
  payment: PaymentDemo,
  voice: VoiceDemo,
  localization: LocalizationDemo,
  performance: PerformanceDemo,
  template: TemplateDemo,
  auction: AuctionDemo,
}

export const DemoStage = ({ slug, look, playing }: DemoStageProps) => {
  const reduce = useReducedMotion()
  const { run, replay } = useReplay()

  const Demo = demos[look.demo]

  return (
    <div
      className={cn(
        'relative h-[212px] text-demo-ink border-b-2 border-b-border bg-[radial-gradient(var(--color-demo-dots)_1px,transparent_1.3px)] bg-size-[9px_9px]',
        CASE_ARTWORK_BACKGROUND[look.color],
      )}
    >
      {playing && (
        <div
          key={`${slug}-${run}`}
          className="flex flex-col items-center justify-center gap-2.5 h-full pt-2 px-[18px] pb-[34px] font-mono font-semibold text-[.94rem]/[normal]"
          id={look.demo}
        >
          <Demo reduce={reduce} />
        </div>
      )}
      <Button
        variant="link"
        id="replay"
        className="absolute right-4 bottom-[7px] flex items-center gap-[.42rem] p-[5px] font-mono font-semibold text-[.835rem]/[normal] no-underline max-mobile:right-2.5"
        onClick={replay}
      >
        <Icon name="rotate" /> Replay demo
      </Button>
    </div>
  )
}
