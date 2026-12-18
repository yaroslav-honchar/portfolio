import type { ReactNode } from 'react'

import { sectionHref, sectionIds } from '@/config/sections'
import { profile } from '@/content'

const bottomLink =
  '[&_:is(a,button)]:relative [&_:is(a,button)]:flex [&_:is(a,button)]:items-center [&_:is(a,button)]:min-h-7 [&_:is(a,button)]:after:absolute [&_:is(a,button)]:after:inset-x-0 [&_:is(a,button)]:after:bottom-0 [&_:is(a,button)]:after:h-0.75 [&_:is(a,button)]:after:bg-accent [&_:is(a,button)]:after:origin-left [&_:is(a,button)]:after:scale-x-0 [&_:is(a,button)]:after:transition-transform [&_:is(a,button)]:after:duration-200 [&_:is(a,button)]:after:ease-[ease] [&_:is(a,button)]:hover:after:scale-x-100'

const bottom = `flex items-center gap-8 mt-[4.3rem] pt-[1.6rem] border-t border-t-current font-mono text-[.925rem]/[normal] max-mobile:flex-wrap max-mobile:gap-[1.2rem] max-mobile:mt-10 ${bottomLink}`

type FooterProps = {
  contact: ReactNode
  playGame: ReactNode
  credit: ReactNode
}

export const Footer = ({ contact, playGame, credit }: FooterProps) => {
  return (
    <footer id={sectionIds.contact} className="pt-[4.7rem] pb-[2.6rem] bg-ink text-bg max-mobile:pt-12 max-mobile:pb-[1.8rem]">
      <div className="wrap">
        {contact}
        <div className={bottom}>
          <span className="mr-auto max-mobile:w-full">© 2026 {profile.name}</span>
          <a href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          {playGame}
          <a href={sectionHref(sectionIds.home)}>Back to the desk</a>
        </div>
        {credit}
      </div>
    </footer>
  )
}
