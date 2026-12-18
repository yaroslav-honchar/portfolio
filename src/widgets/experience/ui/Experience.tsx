import { PixelText } from '@/components/PixelText'
import { Section, SectionHeading } from '@/components/Section'
import { sectionIds } from '@/config/sections'
import { timeline } from '@/content'

import { CareerBreak } from './CareerBreak'
import { EmploymentRow } from './EmploymentRow'

export const Experience = () => {
  return (
    <Section id={sectionIds.experience}>
      <SectionHeading tagline="The long version, newest first.">
        <PixelText text="Experience" />
      </SectionHeading>
      <div className="border-t border-t-line">
        {timeline.map((entry) =>
          entry.kind === 'employment' ? <EmploymentRow key={entry.id} employment={entry} /> : <CareerBreak key={entry.period.from} entry={entry} />,
        )}
      </div>
    </Section>
  )
}
