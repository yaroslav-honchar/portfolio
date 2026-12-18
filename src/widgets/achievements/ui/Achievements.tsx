import { PixelText } from '@/components/PixelText'
import { Section, SectionHeading } from '@/components/Section'
import { employmentAnchor, sectionIds } from '@/config/sections'
import { achievementList } from '@/content'

import { AchievementCard } from './AchievementCard'
import { AchievementCaseCard } from './AchievementCaseCard'

export const Achievements = () => {
  return (
    <Section id={sectionIds.achievements}>
      <SectionHeading tagline="Numbers first, adjectives later.">
        <PixelText text="Achievements" />
      </SectionHeading>
      <ul className="grid grid-cols-4 gap-[clamp(20px,2.3vw,34px)] m-0 p-0 list-none max-tablet:grid-cols-2 max-mobile:gap-4">
        {achievementList.map((achievement) => (
          <li key={achievement.metric} className="flex">
            {achievement.kind === 'case' ? (
              <AchievementCaseCard metric={achievement.metric} label={achievement.label} entry={achievement.case} />
            ) : (
              <AchievementCard
                metric={achievement.metric}
                label={achievement.label}
                footnote={`Experience: ${achievement.employment.company}`}
                href={`#${employmentAnchor(achievement.employment.id)}`}
              />
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
