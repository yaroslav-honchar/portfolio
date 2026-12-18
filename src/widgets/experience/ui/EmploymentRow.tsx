import type { TimelineEmployment } from '@/content'

import { employmentAnchor } from '@/config/sections'

import { CareerEntry } from './CareerEntry'
import { Role } from './Role'

type EmploymentRowProps = { employment: TimelineEmployment }

export const EmploymentRow = ({ employment }: EmploymentRowProps) => {
  return (
    <CareerEntry
      id={employmentAnchor(employment.id)}
      title={employment.company}
      product={employment.product}
      period={employment.period}
      workFormat={employment.workFormat}
    >
      <ol className="m-0 p-0 list-none">
        {employment.roles.map((role) => (
          <Role key={role.title + role.period.from} role={role} />
        ))}
      </ol>
    </CareerEntry>
  )
}
