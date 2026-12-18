'use client'

import { PixelText } from '@/components/PixelText'
import { SoundSwitch } from '@/components/SoundSwitch'
import { sectionHref, sectionIds } from '@/config/sections'
import { profile } from '@/content'
import { ButtonLink } from '@/ui/Button'
import { Icon } from '@/ui/Icon'

import { BULB_STRIP_STYLE } from '../constants/themeBulb'
import { useActiveSection } from '../hooks/useActiveSection'
import { MenuPanel } from './MenuPanel'
import { SectionLinks } from './SectionLinks'
import { ThemeBulb } from './ThemeBulb'

const header = 'sticky top-0 z-5 bg-bg border-b-2 border-b-ink'

const frame = 'wrap relative max-phone:w-[92%]'

const bar =
  'flex items-center justify-between gap-[1.3rem] h-20 max-laptop:h-18 max-tablet:h-16.5 max-mobile:h-16 max-phone:gap-[.45rem]'

// The bulb swings past the window's edge: this strip under the header's border clips it on both axes, so the page never scrolls sideways.
const bulbStrip = 'pointer-events-none absolute inset-x-0 top-[calc(100%+2px)] h-(--bulbDrop) overflow-hidden'

const brand =
  'flex items-center gap-[.7rem] max-mobile:gap-[.4rem] [&_.icon]:w-10.5 [&_.icon]:h-9 max-mobile:[&_.icon]:w-8 [&_.letters]:w-[97px] [&_.letters]:mt-0.75 max-laptop:[&_.letters]:w-20.5 max-mobile:[&_.letters]:w-17.5 max-phone:[&_.letters]:w-[59px] max-tiny:[&_.letters]:hidden'

const nav =
  'flex items-center gap-[clamp(20px,3vw,46px)] ml-auto mr-[clamp(10px,2.4vw,36px)] font-mono font-semibold text-label max-laptop:gap-[clamp(1rem,2.4vw,1.6rem)] max-laptop:mr-2 max-tablet:hidden'

const tools = 'flex items-center gap-[1.35rem] max-laptop:gap-3 max-mobile:gap-[.6rem] max-phone:gap-[.45rem]'

export const Header = () => {
  const active = useActiveSection()

  return (
    <header className={header}>
      <div className={`${frame} ${bar}`}>
        <a className={brand} href={sectionHref(sectionIds.home)} aria-label={`${profile.name} home`}>
          <Icon name="cat" />
          <PixelText text="yh.dev" />
        </a>
        <nav id="nav" className={nav}>
          <SectionLinks active={active} />
        </nav>
        <div className={tools}>
          <ButtonLink size="sm" href={profile.cv} target="_blank" rel="noopener noreferrer">
            <Icon name="download" />
            <span>Download CV</span>
          </ButtonLink>
          <SoundSwitch className="max-tablet:hidden" />
          <MenuPanel tools={<SoundSwitch size="lg" />}>
            <SectionLinks active={active} pixel />
          </MenuPanel>
        </div>
      </div>
      <div className={bulbStrip} style={BULB_STRIP_STYLE}>
        <div className={frame}>
          <ThemeBulb />
        </div>
      </div>
    </header>
  )
}
