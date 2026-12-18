export class Logger {
  constructor(private readonly namespace: string) {}

  info(...message: unknown[]) {
    console.log(`[${this.namespace}]`, ...message)
  }

  warn(...message: unknown[]) {
    console.warn(`[${this.namespace}]`, ...message)
  }

  error(...message: unknown[]) {
    console.error(`[${this.namespace}]`, ...message)
  }
}
