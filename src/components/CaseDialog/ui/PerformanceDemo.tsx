import { featuredCase } from '@/content'
import { cn } from '@/utils/classNames'

import { useDemoStep } from '../hooks/useDemoStep'
import { blocksShown, LOAD_TICKS, phoneLoads } from '../utils/phoneLoads'

const DEMO_TICK_STEP_MS = 100

// The screen both phones load, block by block, in this order.
const DEMO_SCREEN_BLOCKS = ['h-2 bg-demo-ink', 'h-7 bg-demo-card', 'h-1.5 bg-demo-wave', 'h-1.5 w-4/5 bg-demo-wave', 'h-1.5 w-11/12 bg-demo-wave']

const SPEEDUP = featuredCase('performance').metric

type PerformanceDemoProps = { reduce: boolean }

export const PerformanceDemo = ({ reduce }: PerformanceDemoProps) => {
  const tick = useDemoStep(LOAD_TICKS, DEMO_TICK_STEP_MS, reduce)

  return (
    <>
      <div className="flex gap-8">
        {phoneLoads.map((phone) => {
          const shown = blocksShown(phone, tick)

          return (
            <div key={phone.name} className="grid justify-items-center gap-1.5">
              <span className="flex flex-col gap-1.5 w-16 h-[100px] p-1.5 bg-demo-paper border-3 rounded-[8px] shadow-[3px_3px_0_var(--color-demo-ink)]">
                {DEMO_SCREEN_BLOCKS.map((block, i) => (
                  <i key={block} className={cn(block, i < shown ? 'animate-[appear_.2s_both]' : 'invisible')} />
                ))}
              </span>
              <span className="flex items-center gap-1.5">
                {phone.name}
                <svg
                  viewBox="0 0 7 6"
                  className={cn('w-3.5 h-3 fill-current', shown === DEMO_SCREEN_BLOCKS.length ? 'animate-[appear_.2s_both]' : 'invisible')}
                  role="img"
                  aria-label="loaded"
                >
                  <path d="M6 0h1v2H6zM5 2h1v1H5zM4 3h1v1H4zM3 4h1v2H3zM2 3h1v2H2zM1 2h1v2H1zM0 2h1v1H0z" />
                </svg>
              </span>
            </div>
          )
        })}
      </div>
      <span className={cn('px-2 bg-demo-chip border-2 rounded-[4px]', tick === LOAD_TICKS ? 'animate-[appear_.24s_both]' : 'invisible')}>
        {SPEEDUP} faster
      </span>
    </>
  )
}
