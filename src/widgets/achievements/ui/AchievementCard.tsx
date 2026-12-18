import type { ComponentProps } from 'react'

import { PixelText } from '@/components/PixelText'

type AchievementCardProps = { metric: string; label: string; footnote: string } & (
  | { href: string }
  | ({ href?: undefined } & Pick<ComponentProps<'button'>, 'onClick' | 'onPointerEnter'>)
)

const card =
  'flex flex-col items-start gap-[.6rem] w-full p-[1.4rem] text-left leading-[1.48] text-secondary bg-pad border-2 border-border rounded-control shadow-pixel pixel-lift max-mobile:p-4 [&_.letters]:h-[clamp(24px,3.1vw,40px)] [&_.letters]:w-auto [&_.letters]:max-w-full [&_.letters]:mb-[.35rem] [&_.letters]:text-ink max-mobile:[&_.letters]:h-[clamp(18px,6.2vw,26px)]'

export const AchievementCard = ({ metric, label, footnote, ...target }: AchievementCardProps) => {
  const body = (
    <>
      <PixelText text={metric} />
      <span>{label}</span>
      <span className="mt-auto font-mono font-semibold text-[.85rem]/[1.4] text-secondary max-tablet:text-[.8rem]">{footnote}</span>
    </>
  )

  return target.href === undefined ? (
    <button type="button" className={card} {...target}>
      {body}
    </button>
  ) : (
    <a className={card} href={target.href}>
      {body}
    </a>
  )
}
