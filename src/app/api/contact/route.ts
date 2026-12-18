import { withExceptionFilter } from '../exception.filter'
import { contactModule } from './contact.module'

export const POST = withExceptionFilter((request) => contactModule.controller.post(request))
