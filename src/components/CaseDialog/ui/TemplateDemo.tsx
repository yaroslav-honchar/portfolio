import { cn } from '@/utils/classNames'

import { useDemoStep } from '../hooks/useDemoStep'

// The storefront's blocks, top to bottom, and the component each one becomes.
const DEMO_BLOCKS = ['Header', 'Hero', 'Products']

const DEMO_CLONES = ['shop', 'blog', 'docs']

const DEMO_STEP_MS = 450

const panel = 'grid gap-1 p-1.5 bg-demo-paper border-3 rounded-[6px] shadow-[3px_3px_0_var(--color-demo-ink)]'

const fileName = 'whitespace-nowrap text-[.7rem]/[normal] max-tiny:text-[.6rem]'

type TemplateDemoProps = { reduce: boolean }

export const TemplateDemo = ({ reduce }: TemplateDemoProps) => {
  const step = useDemoStep(DEMO_BLOCKS.length + DEMO_CLONES.length, DEMO_STEP_MS, reduce)

  return (
    <>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 w-[min(100%,290px)]">
        <div className="grid gap-1 min-w-0">
          <span className={fileName}>storefront.blade.php</span>
          <span className={panel}>
            {DEMO_BLOCKS.map((block, i) => (
              <i key={block} className={cn('h-[18px] border-2 rounded-[3px]', i < step ? 'border-dashed opacity-40' : 'bg-demo-chip')} />
            ))}
          </span>
        </div>
        <div className="grid gap-1 min-w-0">
          <span className={fileName}>page.tsx</span>
          <span className={panel}>
            {DEMO_BLOCKS.map((block, i) => (
              <span
                key={block}
                className={cn('h-[18px] px-1 truncate bg-demo-card border-2 rounded-[3px] text-[.62rem]/[14px]', i < step ? 'animate-[appear_.24s_both]' : 'invisible')}
              >
                {`<${block} />`}
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="flex gap-2.5">
        {DEMO_CLONES.map((clone, i) => (
          <span
            key={clone}
            className={cn(
              'grid gap-0.5 w-12 p-1 bg-demo-paper border-2 rounded-[4px] shadow-[2px_2px_0_var(--color-demo-ink)]',
              DEMO_BLOCKS.length + i < step ? 'animate-[appear_.24s_both]' : 'invisible',
            )}
          >
            <i className="h-1 bg-demo-ink" />
            <i className="h-2 bg-demo-card" />
            <i className="h-1 w-3/4 bg-demo-wave" />
          </span>
        ))}
      </div>
    </>
  )
}
