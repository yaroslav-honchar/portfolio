import type { ContactMessage } from '@/contracts/contact.schema'

import { CONTACT_MAX_LENGTH } from '@/contracts/contact.constants'
import { readStored, removeStored, writeStored } from '@/lib/storage'

import { contactFields, emptyContactValues, type ContactField } from './contactForm'

const draftKey = 'yh-contact-draft'

export const readDraft = () => readStored('session', draftKey, parseDraft, emptyContactValues)

export const keepDraft = (values: ContactMessage) =>
  writeStored('session', draftKey, JSON.stringify(Object.fromEntries(contactFields.map((field) => [field, values[field]]))))

export const clearDraft = () => removeStored('session', draftKey)

const parseDraft = (stored: string): ContactMessage | undefined => {
  const kept: unknown = JSON.parse(stored)

  if (typeof kept !== 'object' || kept === null || Array.isArray(kept)) return undefined

  const fields: Partial<Record<ContactField, unknown>> = kept

  const text = (field: ContactField) => {
    const value = fields[field]

    return typeof value === 'string' && value.length <= CONTACT_MAX_LENGTH[field] ? value : ''
  }

  return { name: text('name'), email: text('email'), message: text('message') }
}
