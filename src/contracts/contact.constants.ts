// UTF-16 code units, as `maxlength` counts them.
export const CONTACT_MAX_LENGTH = { name: 100, email: 254, message: 5000 } as const

export const CONTACT_HONEYPOT_FIELD = 'website'

export const CONTACT_SEND_TIMEOUT_MS = 15_000
