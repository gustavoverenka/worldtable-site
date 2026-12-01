import type { Config } from './config.js'

// Keep the API and Better Auth on exactly the same origin policy.
export function trustedOrigins(config: Pick<Config, 'APP_ORIGIN' | 'NODE_ENV'>): string[] {
  const canonical = new URL(config.APP_ORIGIN)
  const origins = new Set([canonical.origin])
  const loopback = ['localhost', '127.0.0.1', '[::1]']
  if (config.NODE_ENV !== 'production' && loopback.includes(canonical.hostname)) {
    for (const host of loopback) {
      const alias = new URL(canonical)
      alias.hostname = host
      origins.add(alias.origin)
    }
  }
  return [...origins]
}
