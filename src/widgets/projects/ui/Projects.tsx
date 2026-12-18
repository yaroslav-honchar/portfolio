'use client'

import type { CSSProperties } from 'react'

import { CASE_ARTWORK_BACKGROUND, caseFocusProps, casePresentation, useCaseDialog } from '@/components/CaseDialog'
import { PixelText } from '@/components/PixelText'
import { Section, SectionHeading } from '@/components/Section'
import { sectionIds } from '@/config/sections'
import { featuredCaseList, findCase } from '@/content'
import { pixelWord } from '@/lib/pixel'
import { Icon } from '@/ui/Icon'
import { cn } from '@/utils/classNames'

import { projectArt } from '../constants/projectArt'

const metricArt = featuredCaseList.map(({ metric }) => pixelWord(metric))

// One pixel size for every metric: the widest one fills the card's text width (100cqi), and digits (9 rows) stay at most 1.5x the card title size tall.
// Size chain: title size -> 1.5x cap -> cqi width fit (min of the two) -> the shared row height below.
const metricSize = {
  '--metric-columns': Math.max(...metricArt.map((art) => art.width)),
  '--metric-rows': Math.max(...metricArt.map((art) => art.height)),
} as CSSProperties

export const Projects = () => {
  const { openProject } = useCaseDialog()

  return (
    <Section id={sectionIds.work}>
      <SectionHeading tagline="Each case comes with a tiny demo.">
        <Icon name="folder" />
        <PixelText text="Selected work" />
      </SectionHeading>
      <div className="grid grid-cols-4 max-laptop:grid-cols-2 gap-[clamp(20px,2.3vw,34px)] max-mobile:grid-cols-[1fr] max-mobile:gap-7" style={metricSize}>
        {featuredCaseList.map((c) => {
          const look = casePresentation[c.slug]

          return (
            <button
              key={c.slug}
              className="group flex flex-col items-stretch overflow-hidden text-left bg-pad border-2 border-border rounded-control shadow-pixel pixel-lift"
              onClick={(e) => openProject(c.slug, e.currentTarget)}
              {...caseFocusProps(c.slug)}
            >
              <span
                className={cn(
                  'grid place-items-center w-full aspect-[1.5] max-laptop:aspect-[1.98] border-b-2 border-b-border bg-[radial-gradient(var(--color-artwork-dots)_1px,transparent_1.2px)] bg-size-[10px_10px] max-mobile:aspect-[2.25]',
                  '[&_svg]:h-auto [&_svg]:w-[80%] [&_svg]:[transition:transform_.28s_steps(5)] group-hover:[&_svg]:[transform:scale(1.08)_translateY(-4px)] max-mobile:[&_svg]:w-[71%]',
                  CASE_ARTWORK_BACKGROUND[look.color],
                )}
                dangerouslySetInnerHTML={{ __html: projectArt[c.slug] }}
              />
              <span className="@container [--title-size:1.15rem] max-laptop:[--title-size:1.36rem] max-tablet:[--title-size:1.1rem] max-mobile:[--title-size:1.25rem] grid gap-[.42rem] p-4 leading-[1.48] text-secondary max-laptop:p-[1.2rem] max-tablet:p-4 max-mobile:p-5">
                <span className="font-mono font-semibold text-[.85rem]/[1.4] text-secondary max-tablet:text-[.8rem]">{findCase(c.slug).employment.company}</span>
                <span className="[--metric-pixel:min(100cqi/var(--metric-columns),var(--title-size)*1.5/9)] h-[calc(var(--metric-rows)*var(--metric-pixel))] my-[.35rem] text-ink [&_.letters]:block [&_.letters]:w-auto [&_.letters]:h-[calc(var(--art-height)*var(--metric-pixel))]">
                  <PixelText text={c.metric} />
                </span>
                <strong className="font-mono font-bold text-[length:var(--title-size)]/[1.22] text-ink tracking-[-.055em]">{c.title}</strong>
                <span>{c.impact}</span>
              </span>
            </button>
          )
        })}
      </div>
    </Section>
  )
}
