import type { CaseSlug } from '@/content'

export type HeroEvent = {
  kind: 'case-focus' | 'case-close'
  slug: CaseSlug
}

const listeners = new Set<(event: HeroEvent) => void>()

export const reportHeroEvent = (event: HeroEvent) => {
  for (const listener of listeners) listener(event)
}

export const subscribeToHeroEvents = (listener: (event: HeroEvent) => void) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}
