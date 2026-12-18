import type { EmploymentId } from '@/content'

export const sections = [
  { id: 'home', label: 'Home', inNav: false },
  { id: 'achievements', label: 'Achievements', inNav: false },
  { id: 'work', label: 'Work', inNav: true },
  { id: 'experience', label: 'Experience', inNav: true },
  { id: 'stack', label: 'Stack', inNav: true },
  { id: 'education', label: 'Education', inNav: false },
  { id: 'contact', label: 'Contact', inNav: true },
] as const

export type SectionId = (typeof sections)[number]['id']

export const sectionIds = Object.fromEntries(sections.map((section) => [section.id, section.id])) as { [Id in SectionId]: Id }

export const navSections = sections.filter((section) => section.inNav)

export const sectionHref = (id: SectionId) => `#${id}`

export const employmentAnchor = (id: EmploymentId) => `employment-${id}`
