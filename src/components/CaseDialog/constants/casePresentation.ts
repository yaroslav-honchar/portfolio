import type { CaseSlug } from '@/content'

export type DemoKind = 'payment' | 'voice'

export type CasePresentation = {
  demo: DemoKind
  color: 'orange' | 'violet'
}

export const casePresentation: Record<CaseSlug, CasePresentation> = {
  'payment-flow': { demo: 'payment', color: 'orange' },
  'ai-transcription': { demo: 'voice', color: 'violet' },
}

export const CASE_ARTWORK_BACKGROUND: Record<CasePresentation['color'], string> = {
  orange: 'bg-artwork-orange',
  violet: 'bg-artwork-violet',
}
