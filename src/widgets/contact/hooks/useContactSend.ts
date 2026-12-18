import { useRef, useState } from 'react'

import type { ContactMessage } from '@/contracts/contact.schema'

import { CONTACT_SEND_TIMEOUT_MS, type CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'

import { contactFields, type ContactField } from '../model/contactForm'

type ContactRequest = ContactMessage & { [CONTACT_HONEYPOT_FIELD]: string }

export type ContactSendError = { kind: 'too-many' } | { kind: 'rejected'; fields: ContactField[] } | { kind: 'failed' }

export type ContactSendState = { status: 'idle' } | { status: 'pending' } | { status: 'success' } | { status: 'error'; error: ContactSendError }

const idle: ContactSendState = { status: 'idle' }

export const useContactSend = () => {
  const [sendState, setSendState] = useState<ContactSendState>(idle)
  const pending = useRef<Promise<ContactSendError | undefined>>(undefined)

  const deliver = async (request: ContactRequest) => {
    setSendState({ status: 'pending' })
    const error = await post(request)

    pending.current = undefined
    setSendState(error ? { status: 'error', error } : { status: 'success' })

    return error
  }

  // One request at a time: a call during a send gets the outcome of that send.
  const send = (request: ContactRequest) => (pending.current ??= deliver(request))

  const reset = () => setSendState(idle)

  return { sendState, send, reset }
}

export const post = async (request: ContactRequest): Promise<ContactSendError | undefined> => {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(CONTACT_SEND_TIMEOUT_MS),
    })

    if (response.status === 200) return undefined
    if (response.status === 429) return { kind: 'too-many' }
    if (response.status !== 400) return { kind: 'failed' }

    const fields = rejectedFields(await response.json())

    return fields.length > 0 ? { kind: 'rejected', fields } : { kind: 'failed' }
  } catch {
    return { kind: 'failed' }
  }
}

const rejectedFields = (body: unknown): ContactField[] => {
  const listed = typeof body === 'object' && body !== null && 'fields' in body && Array.isArray(body.fields) ? body.fields : []

  return contactFields.filter((field) => listed.includes(field))
}
