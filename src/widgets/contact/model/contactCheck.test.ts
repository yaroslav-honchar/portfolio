import { deepEqual, ok } from 'node:assert/strict'
import { test } from 'vitest'

import { contactSchema } from '@/contracts/contact.schema'

import { checkContact, recheckNotes } from './contactCheck'
import { contactFields } from './contactForm'

const valid = { name: 'Ann Example', email: 'ann@example.test', message: 'Hello, I have a role for you.' }

test('a Send of valid values gives the trimmed message', () => {
  deepEqual(checkContact({ ...valid, name: '  Ann  ' }), { isValid: true, message: { ...valid, name: 'Ann' } })
})

test('a Send of broken values notes each field with its first text, in form order', () => {
  const check = checkContact({ name: 'Ann', email: '', message: 'short' })

  deepEqual(check, {
    isValid: false,
    notes: { email: 'An email, please, so I can reply.', message: 'A few words, please: at least 10 characters.' },
  })
  ok(!check.isValid)
  deepEqual(Object.keys(check.notes), ['email', 'message'])
})

test('an edit re-checks only noted fields: a fixed field loses its note, a quiet field stays quiet', () => {
  const notes = { email: 'This is not an email address.', message: 'A few words, please: at least 10 characters.' }

  deepEqual(recheckNotes(notes, { name: '', email: 'ann@example.test', message: '' }), { message: 'A few words, please: at least 10 characters.' })
  deepEqual(recheckNotes(notes, { name: '', email: 'a@', message: 'short' }), { email: 'This is not an email address.', message: 'A few words, please: at least 10 characters.' })
})

test('the form fields are the keys of the schema', () => {
  deepEqual(contactFields, Object.keys(contactSchema.shape))
})
