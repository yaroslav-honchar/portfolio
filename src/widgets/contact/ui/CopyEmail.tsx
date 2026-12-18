'use client'

import { Icon } from '@/ui/Icon'
import { IconButton } from '@/ui/IconButton'

import { useCopyEmail, type CopyOutcome } from '../hooks/useCopyEmail'

const mailClass =
  'relative flex flex-wrap items-center gap-[.8rem] font-mono text-[length:clamp(1rem,2.4vw,1.8rem)]/[normal] font-medium tracking-[-.045em] max-mobile:gap-2 max-phone:gap-[.3rem]'

const addressClass = 'min-h-[24px] border-b-2 border-b-accent max-mobile:text-[length:clamp(.9rem,4vw,1.3rem)] max-tiny:text-[.81rem]'

const copyClass = 'hover:text-accent hover:[transform:translateY(-2px)]'

// On phones there is no room beside the address: the note takes the gap above the form, so nothing moves.
const noteClass =
  'flex items-center gap-2 text-[.875rem] tracking-[0] [&_.icon]:h-4.5 [&_.icon]:w-5.5 max-mobile:absolute max-mobile:top-full max-mobile:left-0 max-mobile:mt-1.5'

const notes: Record<CopyOutcome, string> = { copied: 'Copied!', selected: 'Address selected' }

type CopyEmailProps = { email: string }

export const CopyEmail = ({ email }: CopyEmailProps) => {
  const { outcome, addressRef, copy } = useCopyEmail(email)

  return (
    <div className={mailClass}>
      <a ref={addressRef} href={`mailto:${email}`} className={addressClass}>{email}</a>
      <IconButton variant="bare" size="line-md" className={copyClass} id="copy" title="Copy email address" aria-label="Copy email address" onClick={copy}>
        <Icon name="copyIcon" />
      </IconButton>
      <span role="status" id="copied" className={noteClass}>
        {outcome === 'copied' && <Icon name="catPleased" />}
        {outcome && notes[outcome]}
      </span>
    </div>
  )
}
