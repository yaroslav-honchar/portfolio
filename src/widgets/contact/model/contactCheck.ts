// Brings in zod: import this file only dynamically.
import { flattenError } from 'zod/mini'

import { contactSchema, type ContactMessage } from '@/contracts/contact.schema'

import { contactFields, type FieldNotes } from './contactForm'

type ContactCheck = { isValid: true; message: ContactMessage } | { isValid: false; notes: FieldNotes }

export const checkContact = (values: ContactMessage): ContactCheck => {
  const result = contactSchema.safeParse(values)

  if (result.success) return { isValid: true, message: result.data }

  const { fieldErrors } = flattenError(result.error)
  const noted = contactFields.filter((field) => fieldErrors[field])

  // In form order: the form focuses the first noted field.
  return { isValid: false, notes: Object.fromEntries(noted.map((field) => [field, fieldErrors[field]?.[0]])) }
}

export const recheckNotes = (notes: FieldNotes, values: ContactMessage): FieldNotes => {
  const check = checkContact(values)
  const current = check.isValid ? {} : check.notes

  return Object.fromEntries(contactFields.filter((field) => notes[field] && current[field]).map((field) => [field, current[field]]))
}
