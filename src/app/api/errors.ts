export class BadRequestException extends Error {
  constructor(readonly fields: string[]) {
    super(`Invalid fields: ${fields.join(', ')}`)
  }
}

export class ForbiddenException extends Error {}

export class PayloadTooLargeException extends Error {}
