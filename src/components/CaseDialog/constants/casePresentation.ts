import type { CaseSlug } from '@/content'

export type DemoKind = 'payment' | 'chat' | 'voice'

export type CasePresentation = {
  demo: DemoKind
  color: 'orange' | 'green' | 'violet'
}

export const casePresentation: Record<CaseSlug, CasePresentation> = {
  'payment-flow': { demo: 'payment', color: 'orange' },
  'real-time-chat': { demo: 'chat', color: 'green' },
  'ai-transcription': { demo: 'voice', color: 'violet' },
}

export const CASE_ARTWORK_BACKGROUND: Record<CasePresentation['color'], string> = {
  orange: 'bg-artwork-orange',
  green: 'bg-artwork-green',
  violet: 'bg-artwork-violet',
}
