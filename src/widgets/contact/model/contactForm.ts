import type { ContactMessage } from '@/contracts/contact.schema'

export type ContactField = keyof ContactMessage

export type FieldNotes = Partial<Record<ContactField, string>>

// A literal: deriving it from the schema would bring zod into the first load.
export const contactFields: ContactField[] = ['name', 'email', 'message']

export const emptyContactValues: ContactMessage = { name: '', email: '', message: '' }

export const rejectedNotes = (fields: ContactField[]): FieldNotes =>
  Object.fromEntries(fields.map((field) => [field, 'This was not accepted. Check it and send again.']))
