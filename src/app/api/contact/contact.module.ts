import 'server-only'

import { ConfigService } from '../config.service'
import { ContactController } from './contact.controller'
import { SmtpMailerService } from './smtp-mailer.service'

const configService = new ConfigService()
const smtpMailerService = new SmtpMailerService(configService)

export const contactModule = {
  controller: new ContactController(smtpMailerService),
}
