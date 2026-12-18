import type { ErrorResponse } from '@/contracts/api.response'

import { BadRequestException, ForbiddenException, PayloadTooLargeException } from './errors'
import { Logger } from './logger'

const logger = new Logger('ExceptionFilter')

const errorResponse = (status: number, body: ErrorResponse) => Response.json(body, { status })

export const withExceptionFilter =
  (handler: (request: Request) => Promise<Response>) => async (request: Request) => {
    try {
      return await handler(request)
    } catch (error) {
      if (error instanceof BadRequestException) {
        logger.warn(error.message)

        return errorResponse(400, { success: false, fields: error.fields })
      }

      if (error instanceof ForbiddenException) {
        logger.warn(error.message)

        return errorResponse(403, { success: false })
      }

      if (error instanceof PayloadTooLargeException) {
        logger.warn(error.message)

        return errorResponse(413, { success: false })
      }

      logger.error(error)

      return errorResponse(500, { success: false })
    }
  }
