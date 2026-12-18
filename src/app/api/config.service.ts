import 'server-only'

type EnvKeys = 'SMTP_HOST' | 'SMTP_PORT' | 'SMTP_SECURE' | 'SMTP_REQUIRE_TLS' | 'SMTP_USER' | 'SMTP_PASS' | 'SMTP_FROM' | 'SMTP_TO'

export class ConfigService {
  get(key: EnvKeys): string | null {
    const value = process.env[key]

    return value ?? null
  }

  getOrThrow(key: EnvKeys): string {
    const value = this.get(key)

    if (!value) {
      throw new Error(`[ConfigService] Env variable ${key} is not set`)
    }

    return value
  }
}
