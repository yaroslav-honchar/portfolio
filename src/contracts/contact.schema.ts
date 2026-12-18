import { maxLength, minLength, object, type output, regex, regexes, string, trim } from 'zod/mini'

import { CONTACT_MAX_LENGTH } from './contact.constants'

const asks = {
  name: 'A name, please. A nickname works too.',
  email: 'An email, please, so I can reply.',
  message: 'A few words, please: at least 10 characters.',
}

const atMost = (max: number) => maxLength(max, `Use at most ${max} characters.`)

export const contactSchema = object({
  name: string(asks.name).check(trim(), minLength(1, asks.name), atMost(CONTACT_MAX_LENGTH.name)),
  email: string(asks.email).check(
    trim(),
    minLength(1, asks.email),
    atMost(CONTACT_MAX_LENGTH.email),
    regex(regexes.email, 'This is not an email address.'),
  ),
  message: string(asks.message).check(
    trim(),
    minLength(10, asks.message),
    atMost(CONTACT_MAX_LENGTH.message),
  ),
})

export type ContactMessage = output<typeof contactSchema>
