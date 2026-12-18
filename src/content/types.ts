export type YearMonth = `${number}-${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12'}`

export type Period = {
  from: YearMonth
  to: YearMonth | 'present'
}

export type Profile = {
  name: string
  title: string
  location: string
  about: string
  email: string
  github: string
  linkedin: string
  cv: string
}

export type WorkFormat = 'On-site' | 'Hybrid' | 'Remote'

export type Role<CaseSlug extends string = string> = {
  title: string
  period: Period
  team?: string
  promoted?: boolean
  results: string[]
  cases?: CaseSlug[]
}

export type Employment<Id extends string = string, CaseSlug extends string = string> = {
  kind: 'employment'
  id: Id
  company: string
  product: string
  workFormat?: WorkFormat
  roles: Role<CaseSlug>[]
}

export type CareerBreak = {
  kind: 'break'
  title: string
  description: string
  period: Period
}

export type Case = {
  title: string
  impact: string
  story: string
}

export type Achievement<Id extends string = string, CaseSlug extends string = string> = {
  metric: string
  label: string
  link: { case: CaseSlug } | { employment: Id }
}

export type SkillGroup = {
  name: string
  skills: string[]
}

export type Study = {
  institution: string
  programme: string
  period: Period
}

export type Language = {
  language: string
  level: string
}
