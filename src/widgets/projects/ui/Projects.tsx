'use client'

import { CASE_ARTWORK_BACKGROUND, caseFocusProps, casePresentation, useCaseDialog } from '@/components/CaseDialog'
import { PixelText } from '@/components/PixelText'
import { Section, SectionHeading } from '@/components/Section'
import { sectionIds } from '@/config/sections'
import { caseList, findCase } from '@/content'
import { Icon } from '@/ui/Icon'
import { cn } from '@/utils/classNames'

import { projectArt } from '../constants/projectArt'

export const Projects = () => {
  const { openProject } = useCaseDialog()

  return (
    <Section id={sectionIds.work}>
      <SectionHeading tagline="Three cases, each with a tiny demo.">
        <Icon name="folder" />
        <PixelText text="Selected work" />
      </SectionHeading>
      <div className="grid grid-cols-3 gap-[clamp(20px,2.3vw,34px)] max-mobile:grid-cols-[1fr] max-mobile:gap-7">
        {caseList.map((c) => {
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
                  'grid place-items-center w-full aspect-[1.98] border-b-2 border-b-border bg-[radial-gradient(var(--color-artwork-dots)_1px,transparent_1.2px)] bg-size-[10px_10px] max-mobile:aspect-[2.25]',
                  '[&_svg]:h-auto [&_svg]:w-[80%] [&_svg]:[transition:transform_.28s_steps(5)] group-hover:[&_svg]:[transform:scale(1.08)_translateY(-4px)] max-mobile:[&_svg]:w-[71%]',
                  CASE_ARTWORK_BACKGROUND[look.color],
                )}
                dangerouslySetInnerHTML={{ __html: projectArt[look.demo] }}
              />
              <span className="grid gap-[.42rem] p-[1.4rem] leading-[1.48] text-secondary max-laptop:p-[1.2rem] max-tablet:p-4 max-mobile:p-5">
                <span className="font-mono font-semibold text-[.85rem]/[1.4] text-secondary max-tablet:text-[.8rem]">{findCase(c.slug).employment.company}</span>
                <strong className="font-mono font-bold text-[1.36rem]/[1.22] text-ink tracking-[-.055em] max-tablet:text-[1.1rem] max-mobile:text-[1.25rem]">{c.title}</strong>
                <span>{c.impact}</span>
              </span>
            </button>
          )
        })}
      </div>
    </Section>
  )
}
