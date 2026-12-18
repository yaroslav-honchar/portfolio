export class BadRequestException extends Error {
  constructor(readonly fields: string[]) {
    super(`Invalid fields: ${fields.join(', ')}`)
  }
}
