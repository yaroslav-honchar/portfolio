import type { AnimationEvent, Ref } from 'react'

import { cn } from '@/utils/classNames'

import { POOLED_SIGN_CLASS, SIGN_CLASS, SIGNS_CLASS, STILL_SIGN_CLASS } from '../constants/signClasses'
import { signPoolSize } from '../model/deskSigns'
import { Glyphs } from './Glyphs'

const slots = Array.from({ length: signPoolSize }, (_, slot) => slot)

type RisingSignsProps = { ref: Ref<HTMLDivElement> }

export const RisingSigns = ({ ref }: RisingSignsProps) => {
  return (
    <div className={SIGNS_CLASS} ref={ref} onAnimationEnd={endRise}>
      {slots.map((slot) => (
        <span key={slot} className={cn(SIGN_CLASS, POOLED_SIGN_CLASS)}>
          <Glyphs />
        </span>
      ))}
      <span className={cn(SIGN_CLASS, STILL_SIGN_CLASS)} hidden>
        <Glyphs />
      </span>
    </div>
  )
}

const endRise = (e: AnimationEvent<HTMLDivElement>) => {
  if (e.animationName === 'signRise' && e.target instanceof HTMLElement) e.target.classList.remove('rising')
}
