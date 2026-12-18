import { PixelText } from '@/components/PixelText'
import { sectionHref, sectionIds } from '@/config/sections'
import { profile } from '@/content'
import { ButtonLink } from '@/ui/Button'
import { Icon } from '@/ui/Icon'
import { IconButtonLink } from '@/ui/IconButton'

import { Desk } from './Desk'

const sectionClass =
  'wrap grid min-h-[565px] grid-cols-[46%_54%] items-center pt-[clamp(48px,5.1vw,80px)] pb-[clamp(60px,6.6vw,108px)] wide:pt-18 wide:pb-[94px] max-laptop:min-h-0 max-mobile:grid-cols-[1fr] max-mobile:gap-[.65rem] max-mobile:pt-12 max-mobile:pb-[2.8rem] max-phone:pt-[2.2rem]'

const statusClass = 'm-0 mb-7 flex items-center gap-[.72rem] font-mono text-[.89rem]/[normal] font-semibold text-secondary max-mobile:mb-[1.3rem]'

const statusDotClass =
  'block size-3 animate-[statusPulse_3s_ease-in-out_infinite] border-2 border-ink bg-status [box-shadow:0_0_0_3px_var(--color-status-glow)]'

const nameClass = 'm-0 mb-[1.65rem] grid w-[min(100%,530px)] gap-[clamp(10px,1vw,16px)] [&>.letters]:w-full max-mobile:mb-[1.3rem] max-mobile:w-[98%] max-mobile:max-w-[405px]'

const roleClass =
  'm-0 mb-[.95rem] flex items-center gap-[.55rem] font-mono text-[length:clamp(1.2rem,1.8vw,1.57rem)]/[1.25] font-bold tracking-[-.05em] max-tablet:text-[1.14rem] max-mobile:text-[length:clamp(1.1rem,5vw,1.35rem)]'

const summaryClass =
  'mx-0 mt-[.7rem] mb-[1.8rem] max-w-[520px] text-[length:clamp(1.0625rem,1.31vw,1.16rem)] leading-[1.6] font-medium tracking-[-.01em] text-secondary max-laptop:max-w-[370px] max-tablet:text-[1rem] max-mobile:mb-[1.4rem] max-mobile:max-w-[430px]'

const externalClass =
  'transition-[color,transform] duration-150 ease-[ease] hover:text-accent hover:[transform:translateY(-2px)]'

export const Hero = () => {
  return (
    <section className={sectionClass} aria-label="Introduction">
      <div className="max-mobile:m-auto max-mobile:w-full max-mobile:max-w-[470px]">
        <p className={statusClass}><i className={statusDotClass} />Available for work</p>
        <h1 aria-label={profile.name} className={nameClass}>
          <PixelText text="Yaroslav" />
          <span className="flex items-end gap-[3.3%] [&_.letters]:w-[87.72%]">
            <PixelText text="Honchar" />
            <i className="w-[9%] [aspect-ratio:3/1] bg-accent" />
          </span>
        </h1>
        <p className={roleClass}><span aria-hidden="true" className="tracking-[-.11em] text-note">&gt;_</span> {profile.title}</p>
        <p className={summaryClass}>{profile.about}</p>
        <div className="flex items-center gap-[1.15rem] max-tablet:gap-[.7rem]">
          <ButtonLink variant="primary" className="mr-2" href={sectionHref(sectionIds.contact)}><Icon name="email" />Get in touch</ButtonLink>
          <IconButtonLink variant="bare" size="line-lg" href={profile.github} className={externalClass} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub"><Icon name="github" /></IconButtonLink>
          <IconButtonLink variant="bare" size="line-lg" href={profile.linkedin} className={externalClass} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn"><Icon name="linkedin" /></IconButtonLink>
        </div>
      </div>
      <Desk />
    </section>
  )
}
