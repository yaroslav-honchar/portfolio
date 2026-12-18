import type { CareerBreak as CareerBreakEntry } from '@/content'

import { CareerEntry } from './CareerEntry'

type CareerBreakProps = { entry: CareerBreakEntry }

export const CareerBreak = ({ entry }: CareerBreakProps) => {
  return (
    <CareerEntry title={entry.title} period={entry.period}>
      <p className="m-0 leading-[1.65] text-secondary">{entry.description}</p>
    </CareerEntry>
  )
}
