import type { ReactNode } from 'react'

import { Icon, type IconName } from '@/ui/Icon'

import type { ContactSendState } from '../hooks/useContactSend'

const faces: Record<Exclude<ContactSendState['status'], 'idle'>, IconName> = {
  pending: 'catWaiting',
  success: 'catPleased',
  error: 'catSad',
}

type StatusTextProps = { state: ContactSendState; email: string }

export const StatusText = ({ state, email }: StatusTextProps) => {
  if (state.status === 'idle') return null

  return (
    <span className="flex items-center gap-3 [&_.icon]:h-9 [&_.icon]:w-11">
      <Icon name={faces[state.status]} />
      <span>{statusText(state, email)}</span>
    </span>
  )
}

const statusText = (state: Exclude<ContactSendState, { status: 'idle' }>, email: string): ReactNode => {
  const address = <a href={`mailto:${email}`} className="border-b-2 border-b-accent wrap-anywhere">{email}</a>

  switch (state.status) {
    case 'pending':
      return 'On its way…'
    case 'success':
      return 'Delivered. The cat is pleased, and so am I.'
    case 'error':
      return state.error.kind === 'too-many' ? (
        <>Too many messages were sent. Please try again later or write to {address}.</>
      ) : (
        <>The message could not be sent. Please write to {address}.</>
      )
  }
}
