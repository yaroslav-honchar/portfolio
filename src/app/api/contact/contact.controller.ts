import { flattenError } from 'zod/mini'

import type { SuccessResponse } from '@/contracts/api.response'

import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'
import { contactSchema } from '@/contracts/contact.schema'

import type { SmtpMailerService } from './smtp-mailer.service'

import { BadRequestException, ForbiddenException, PayloadTooLargeException } from '../errors'

// The longest valid body: 5354 UTF-16 units of fields, each at most 6 bytes once JSON escapes it
// (`\u0001`; a letter is 2–3 bytes in UTF-8), plus keys and the honeypot — about 32.2 KB.
export const CONTACT_BODY_MAX_BYTES = 32 * 1024

export class ContactController {
  constructor(private readonly smtpMailerService: Pick<SmtpMailerService, 'sendEmail'>) {}

  async post(request: Request): Promise<Response> {
    if (!isSameHost(request)) throw new ForbiddenException('Foreign or missing origin')

    const body = parseJson(await readText(request))
    const result = contactSchema.safeParse(body)

    if (!result.success)
      throw new BadRequestException(Object.keys(flattenError(result.error).fieldErrors))

    if (!body[CONTACT_HONEYPOT_FIELD]) await this.smtpMailerService.sendEmail(result.data)

    return Response.json({ success: true } satisfies SuccessResponse)
  }
}

// Not request.url: under `next start` it holds the server's own hostname, not the host the browser addressed.
const isSameHost = (request: Request) => {
  const origin = URL.parse(request.headers.get('origin') ?? '')

  return origin !== null && origin.host === (request.headers.get('x-forwarded-host') ?? request.headers.get('host'))
}

// Content-Length may be missing or false, so the stream is counted too and dropped at the limit.
const readText = async (request: Request) => {
  if (Number(request.headers.get('content-length')) > CONTACT_BODY_MAX_BYTES) throw tooLarge()

  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let size = 0

  if (!reader) return text

  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    size += chunk.value.byteLength

    if (size > CONTACT_BODY_MAX_BYTES) {
      await reader.cancel()

      throw tooLarge()
    }

    text += decoder.decode(chunk.value, { stream: true })
  }

  return text + decoder.decode()
}

const tooLarge = () => new PayloadTooLargeException(`Body over ${CONTACT_BODY_MAX_BYTES} bytes`)

const parseJson = (text: string) => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
