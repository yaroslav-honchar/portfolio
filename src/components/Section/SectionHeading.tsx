import type { ReactNode } from 'react'

import { cn } from '@/utils/classNames'

type SectionHeadingProps = {
  large?: boolean
  tagline?: string
  children: ReactNode
}

const frame =
  'flex items-center gap-[.85rem] m-0 max-mobile:gap-[.72rem] [&_.icon]:w-10 [&_.icon]:h-9 max-mobile:[&_.icon]:w-[31px] max-mobile:[&_.icon]:h-[30px]'
const letters =
  '[&_.letters]:h-[clamp(25px,2.5vw,36px)] [&_.letters]:w-auto [&_.letters]:max-w-[88%] max-mobile:[&_.letters]:h-auto max-mobile:[&_.letters]:max-h-[27px] max-mobile:[&_.letters]:max-w-[81%]'
// No `max-mobile:h-auto`, unlike `letters`: the clamp height holds on phones too.
const largeLetters =
  '[&_.letters]:h-[clamp(28px,4.6vw,66px)] [&_.letters]:w-auto [&_.letters]:max-w-[88%] max-mobile:[&_.letters]:max-h-[40px] max-mobile:[&_.letters]:max-w-[96%]'

export const SectionHeading = ({ large, tagline, children }: SectionHeadingProps) => {
  return (
    <hgroup className="mb-[2.12rem] max-mobile:mb-[1.6rem]">
      <h2 className={cn(frame, large ? largeLetters : letters)}>{children}</h2>
      {tagline && <p className="mt-[.8rem] mb-0 text-secondary">{tagline}</p>}
    </hgroup>
  )
}
