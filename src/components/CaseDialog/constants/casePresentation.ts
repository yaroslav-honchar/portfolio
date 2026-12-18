import type { CaseSlug } from '@/content'

export type DemoKind = 'payment' | 'voice' | 'localization' | 'performance' | 'template' | 'auction'

export type CasePresentation = {
  demo: DemoKind
  color: 'orange' | 'violet' | 'mint' | 'sky' | 'rose' | 'lime'
}

export const casePresentation: Record<CaseSlug, CasePresentation> = {
  'payment-flow': { demo: 'payment', color: 'orange' },
  'ai-note-taker': { demo: 'voice', color: 'violet' },
  localization: { demo: 'localization', color: 'mint' },
  performance: { demo: 'performance', color: 'sky' },
  'react-service': { demo: 'template', color: 'rose' },
  'shopify-auctions': { demo: 'auction', color: 'lime' },
}

export const CASE_ARTWORK_BACKGROUND: Record<CasePresentation['color'], string> = {
  orange: 'bg-artwork-orange',
  violet: 'bg-artwork-violet',
  mint: 'bg-artwork-mint',
  sky: 'bg-artwork-sky',
  rose: 'bg-artwork-rose',
  lime: 'bg-artwork-lime',
}
