import type { SignKind } from '../model/deskSigns'

// Whole CSS pixels keep the glyphs crisp.
export const SIGNS_CLASS = '[--px:3px] max-mobile:[--px:2px]'

// `sign`, `still` and `rising` are hooks of `useRisingSigns`.
export const SIGN_CLASS =
  'sign absolute bottom-0 left-0 data-[kind=note]:text-note data-[kind=z]:text-secondary [&.rising]:[animation:signRise_var(--rise)_var(--ease)]'

export const POOLED_SIGN_CLASS = 'opacity-0 motion-reduce:hidden'

export const STILL_SIGN_CLASS = 'still opacity-100 [transform:translate(calc(-4*var(--px)),calc(-6*var(--px)))]'

export const GLYPH_CLASS =
  'hidden h-[calc(var(--px)*var(--h))] w-[calc(var(--px)*var(--w))] [.rising_&]:[animation:signSway_calc(var(--rise)/2)_ease-in-out_infinite_alternate]'

export const GLYPH_SHOWN_CLASS: Record<SignKind, string> = {
  note: '[[data-kind=note]_&]:block',
  z: '[[data-kind=z]_&]:block',
}
