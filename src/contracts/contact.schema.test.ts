import { deepEqual } from 'node:assert/strict'
import { test } from 'vitest'
import { flattenError } from 'zod/mini'

import { CONTACT_MAX_LENGTH } from './contact.constants'
import { contactSchema } from './contact.schema'

const valid = { name: 'Ann Example', email: 'ann@example.test', message: 'Hello, I have a role for you.' }

const textsOf = (input: unknown) => {
  const result = contactSchema.safeParse(input)

  return result.success ? {} : Object.fromEntries(Object.entries(flattenError(result.error).fieldErrors).map(([field, texts]) => [field, texts?.[0]]))
}

test('a message within the rules is accepted trimmed', () => {
  deepEqual(contactSchema.safeParse({ name: '  Ann  ', email: '  a@b.co  ', message: `  ${valid.message}\n` }).data, {
    name: 'Ann',
    email: 'a@b.co',
    message: valid.message,
  })
})

test('an empty, blank or missing field asks for it', () => {
  const asks = { name: 'A name, please. A nickname works too.', email: 'An email, please, so I can reply.', message: 'A few words, please: at least 10 characters.' }

  deepEqual(textsOf({}), asks)
  deepEqual(textsOf({ name: '', email: '', message: '' }), asks)
  deepEqual(textsOf({ name: '   ', email: ' ', message: '\n\t' }), asks)
  deepEqual(textsOf({ ...valid, name: 42 }), { name: asks.name }, 'a value that is not text counts as missing')
})

test('a message of 1–9 characters after trimming asks for at least 10', () => {
  deepEqual(textsOf({ ...valid, message: '  a  ' }), { message: 'A few words, please: at least 10 characters.' })
  deepEqual(textsOf({ ...valid, message: `  ${'a'.repeat(9)}  ` }), { message: 'A few words, please: at least 10 characters.' })
  deepEqual(textsOf({ ...valid, message: 'a'.repeat(10) }), {})
})

test('a value over its maximum names that maximum', () => {
  for (const field of ['name', 'email', 'message'] as const) {
    const over = field === 'email' ? `${'a'.repeat(CONTACT_MAX_LENGTH.email)}@b.co` : 'a'.repeat(CONTACT_MAX_LENGTH[field] + 1)

    deepEqual(textsOf({ ...valid, [field]: over }), { [field]: `Use at most ${CONTACT_MAX_LENGTH[field]} characters.` }, field)
  }

  deepEqual(CONTACT_MAX_LENGTH, { name: 100, email: 254, message: 5000 })
})

test('an address the schema does not accept is not an email address', () => {
  for (const email of ['a@', 'ann.example.test', 'ann @example.test', 'a@b', 'Yaroslav<x@example.test>', 'a@example.test,c'])
    deepEqual(textsOf({ ...valid, email }), { email: 'This is not an email address.' }, email)
  for (const email of ['ann+jobs@example.test', 'ann.o-brien@mail.example.test', "o'brien@example.test"]) deepEqual(textsOf({ ...valid, email }), {}, email)
})
