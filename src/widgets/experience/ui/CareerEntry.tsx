import type { ReactNode } from 'react'

import type { Period, WorkFormat } from '@/content'

import { formatPeriod } from '@/content'

type CareerEntryProps = {
  id?: string
  title: string
  product?: string
  period: Period
  workFormat?: WorkFormat
  children: ReactNode
}

export const CareerEntry = ({ id, title, product, period, workFormat, children }: CareerEntryProps) => {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)] gap-[clamp(1.5rem,4vw,3.5rem)] py-8 border-b border-b-line max-mobile:grid-cols-[1fr] max-mobile:gap-[.9rem]" id={id}>
      <div>
        <h3 className="m-0 font-mono font-bold text-[1.36rem]/[1.22] text-ink tracking-[-.055em] max-mobile:text-[1.19rem]">{title}</h3>
        {product && <p className="mt-[.55rem] mb-0 max-w-[300px] leading-[1.6] text-secondary">{product}</p>}
        <p className="mt-[.9rem] mb-0 max-w-[300px] font-mono font-semibold text-hint text-ink">
          {formatPeriod(period)}
          {workFormat && <span className="font-medium text-secondary"> · {workFormat}</span>}
        </p>
      </div>
      {children}
    </article>
  )
}
