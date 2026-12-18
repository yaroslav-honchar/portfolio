import type { ReactNode } from 'react'

import type { SectionId } from '@/config/sections'

type SectionProps = {
  id: SectionId
  focusTarget?: boolean
  children: ReactNode
}

export const Section = ({ id, focusTarget, children }: SectionProps) => {
  return (
    <section
      className={`wrap pt-12 pb-[5.25rem] border-t-2 border-t-ink max-tablet:pt-[2.4rem] max-tablet:pb-[3.4rem] ${focusTarget ? 'focus:[outline:none]' : ''}`}
      id={id}
      tabIndex={focusTarget ? -1 : undefined}
    >
      {children}
    </section>
  )
}
