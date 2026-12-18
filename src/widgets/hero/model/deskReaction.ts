import type { CaseSlug } from '@/content'
import type { HeroEvent } from '@/lib/heroEvents'
import type { Face } from '@/lib/pixel/desk'

export type DeskReaction = {
  face: Face
  ms: number
}

const caseFace: Record<CaseSlug, Face> = {
  'payment-flow': 'check',
  'real-time-chat': 'chat',
  'ai-transcription': 'audio',
}

const reactionMs: Record<HeroEvent['kind'], number> = {
  'case-focus': 1750,
  'case-close': 2500,
}

export const deskReaction = (event: HeroEvent): DeskReaction => ({ face: caseFace[event.slug], ms: reactionMs[event.kind] })
