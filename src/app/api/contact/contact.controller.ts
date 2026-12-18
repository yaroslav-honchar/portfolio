import { flattenError } from 'zod/mini'

import type { SuccessResponse } from '@/contracts/api.response'

import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'
import { contactSchema } from '@/contracts/contact.schema'

import type { SmtpMailerService } from './smtp-mailer.service'

import { BadRequestException } from '../errors'

export class ContactController {
  constructor(private readonly smtpMailerService: Pick<SmtpMailerService, 'sendEmail'>) {}

  async post(request: Request): Promise<Response> {
    const body = await request.json().catch(() => null)
    const result = contactSchema.safeParse(body)

    if (!result.success)
      throw new BadRequestException(Object.keys(flattenError(result.error).fieldErrors))

    if (!body[CONTACT_HONEYPOT_FIELD]) await this.smtpMailerService.sendEmail(result.data)

    return Response.json({ success: true } satisfies SuccessResponse)
  }
}
