import type { Case, CareerBreak, Employment, Period, Role, YearMonth } from './types'

import { achievements, career, cases, type CaseSlug, type EmploymentId } from './data'

export { education, languages, profile, skillGroups } from './data'
export type { CaseSlug, EmploymentId } from './data'
export type * from './types'

export type CaseEntry = Case & { slug: CaseSlug }

export type TimelineRole = Omit<Role, 'cases'> & { current: boolean; cases: CaseEntry[] }

export type TimelineEmployment = Omit<Employment<EmploymentId>, 'roles'> & { period: Period; roles: TimelineRole[] }

export type TimelineEntry = TimelineEmployment | CareerBreak

export type CaseInContext = {
  case: CaseEntry
  employment: Employment<EmploymentId, CaseSlug>
  role: Role<CaseSlug>
}

export type AchievementEntry = { metric: string; label: string } & (
  | { kind: 'case'; case: CaseEntry }
  | { kind: 'employment'; employment: TimelineEmployment }
)

const caseEntry = (slug: CaseSlug): CaseEntry => ({ slug, ...cases[slug] })

const employments = career.filter((e) => e.kind === 'employment')

const spanOf = (roles: Role[]): Period => {
  return { from: roles[roles.length - 1].period.from, to: roles[0].period.to }
}

export const timeline: TimelineEntry[] = career.map((entry) =>
  entry.kind === 'break'
    ? entry
    : {
        ...entry,
        period: spanOf(entry.roles),
        roles: entry.roles.map(({ cases: slugs = [], ...role }) => ({
          ...role,
          current: role.period.to === 'present',
          cases: slugs.map(caseEntry),
        })),
      },
)

export const caseList: CaseEntry[] = (Object.keys(cases) as CaseSlug[]).map(caseEntry)

export const findCase = (slug: CaseSlug): CaseInContext => {
  for (const employment of employments)
    for (const role of employment.roles)
      if (role.cases?.includes(slug)) return { case: caseEntry(slug), employment, role }
  throw new Error(`No Role links to Case "${slug}"`)
}

export const findEmployment = (id: EmploymentId): TimelineEmployment => {
  const found = timeline.find((e): e is TimelineEmployment => e.kind === 'employment' && e.id === id)

  if (!found) throw new Error(`No Employment "${id}"`)
  return found
}

export const achievementList: AchievementEntry[] = achievements.map(({ metric, label, link }) =>
  'case' in link
    ? { metric, label, kind: 'case', case: caseEntry(link.case) }
    : { metric, label, kind: 'employment', employment: findEmployment(link.employment) },
)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const formatMonth = (value: YearMonth | 'present') => {
  if (value === 'present') return 'present'
  const [year, month] = value.split('-')

  return `${MONTHS[Number(month) - 1]} ${year}`
}

export const formatPeriod = ({ from, to }: Period): string => {
  return `${formatMonth(from)} – ${formatMonth(to)}`
}

export const formatYears = ({ from, to }: Period): string => {
  const start = from.slice(0, 4)
  const end = to === 'present' ? 'present' : to.slice(0, 4)

  return start === end ? start : `${start}–${end}`
}
