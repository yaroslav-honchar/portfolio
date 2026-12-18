import { PixelText } from '@/components/PixelText'
import { Section, SectionHeading, SECTION_ROW, SECTION_ROW_HEADING, SECTION_ROWS, SECTION_TAG, SECTION_TAGS } from '@/components/Section'
import { sectionIds } from '@/config/sections'
import { skillGroups } from '@/content'

export const Skills = () => {
  return (
    <Section id={sectionIds.stack} focusTarget>
      <SectionHeading tagline="Some of it is collectable in the game.">
        <PixelText text="Tech stack" />
      </SectionHeading>
      <div className={SECTION_ROWS}>
        {skillGroups.map((group) => (
          <div className={SECTION_ROW} key={group.name}>
            <h3 className={SECTION_ROW_HEADING}>{group.name}</h3>
            <ul className={SECTION_TAGS}>
              {group.skills.map((skill) => (
                <li key={skill} className={SECTION_TAG}>
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}
