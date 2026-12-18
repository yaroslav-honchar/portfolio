export const nextCase = <T extends { slug: string }>(cases: T[], slug: T['slug']): T =>
  cases[(cases.findIndex((c) => c.slug === slug) + 1) % cases.length]
