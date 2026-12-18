'use client'

import { useIsHydrated } from '@/hooks/useIsHydrated'
import { Button } from '@/ui/Button'
import { Input } from '@/ui/Input'
import { Textarea } from '@/ui/Textarea'

import { useContactForm } from '../hooks/useContactForm'
import { Honeypot } from './Honeypot'
import { StatusText } from './StatusText'

// On the inverted footer frames in the page's own `--border` would not show.
const formClass =
  '[--border:var(--bg)] mt-[2.8rem] grid max-w-[760px] grid-cols-[1fr_1fr] gap-x-[1.6rem] gap-y-[1.3rem] max-mobile:mt-[2.2rem] max-mobile:grid-cols-[1fr] max-mobile:gap-[1.1rem]'

const sendRowClass = 'col-span-full mt-[.4rem] flex flex-wrap items-center gap-x-[1.6rem] gap-y-4'

// `min-h-9`: the face must not move the page when it appears.
const statusClass = 'm-0 min-h-9 flex-[1_1_16rem] font-mono text-label'

type ContactFormProps = { email: string }

export const ContactForm = ({ email }: ContactFormProps) => {
  const { field, submit, loadCheck, isBusy, sendState } = useContactForm()
  const isHydrated = useIsHydrated()

  return (
    <form className={formClass} aria-label="Send a message" noValidate onFocus={loadCheck} onSubmit={submit}>
      <Input label="Who’s there?" type="text" autoComplete="name" placeholder="Ada Lovelace" {...field('name')} />
      <Input label="Where do I reply?" type="email" autoComplete="email" placeholder="ada@analytical-engine.example" {...field('email')} />
      <Textarea label="What’s on your mind?" autoComplete="off" className="col-span-full" rows={6} {...field('message')} />
      <Honeypot />
      <div className={sendRowClass}>
        {/* Disabled until hydrated, so the form never submits natively. */}
        <Button variant="primary" type="submit" className="min-w-32" disabled={!isHydrated} aria-disabled={isBusy || undefined}>
          Ping me
        </Button>
        <p id="contactStatus" className={statusClass} role="status" aria-live="polite">
          <StatusText state={sendState} email={email} />
        </p>
      </div>
    </form>
  )
}
