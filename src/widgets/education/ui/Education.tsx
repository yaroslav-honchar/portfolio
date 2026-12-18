import { PixelText } from '@/components/PixelText'
import { Section, SectionHeading, SECTION_ROW, SECTION_ROW_HEADING, SECTION_ROWS, SECTION_TAG, SECTION_TAGS } from '@/components/Section'
import { sectionIds } from '@/config/sections'
import { education, formatYears, languages } from '@/content'

export const Education = () => {
  return (
    <Section id={sectionIds.education}>
      <SectionHeading tagline="Commerce first, code later.">
        <PixelText text="Education" />
      </SectionHeading>
      <div className={SECTION_ROWS}>
        {education.map((study) => (
          <div className={SECTION_ROW} key={study.institution}>
            <h3 className={SECTION_ROW_HEADING}>{study.institution}</h3>
            <div>
              <p className="mt-[.3rem] mb-0 text-ink">{study.programme}</p>
              <p className="mt-[.3rem] mb-0 font-mono font-medium text-[.85rem]/[normal] text-secondary">{formatYears(study.period)}</p>
            </div>
          </div>
        ))}
        <div className={SECTION_ROW}>
          <h3 className={SECTION_ROW_HEADING}>Languages</h3>
          <ul className={SECTION_TAGS}>
            {languages.map(({ language, level }) => (
              <li key={language} className={SECTION_TAG}>
                {`${language} — ${level}`}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}
