import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('127.0.0.1'),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  APP_ORIGIN: z.url().transform((value) => new URL(value).origin),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32)
    .refine((v) => !v.startsWith('replace-'), 'Gere um segredo local.'),
  DATABASE_URL: z.url().refine((value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol)),
  EMAIL_MODE: z.enum(['mailpit', 'smtp', 'resend']).default('mailpit'),
  RESEND_API_KEY: z.string().trim().optional(),
  SMTP_HOST: z.string().min(1).default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().min(1),
  EMAIL_REPLY_TO: z.email().optional(),
})
export class ConfigurationError extends Error {
  constructor(public readonly fields: string[]) {
    super(`Configuração inválida: ${fields.join(', ')}`)
    this.name = 'ConfigurationError'
  }
}

export function parseConfig(env: NodeJS.ProcessEnv) {
  const parsed = schema.safeParse(env)
  if (!parsed.success)
    throw new ConfigurationError([...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))])
  const config = parsed.data
  if (config.NODE_ENV === 'production' && !config.APP_ORIGIN.startsWith('https://'))
    throw new ConfigurationError(['APP_ORIGIN'])
  if (config.NODE_ENV === 'production' && config.EMAIL_MODE === 'mailpit')
    throw new ConfigurationError(['EMAIL_MODE'])

  const address = config.EMAIL_FROM.match(/(?:<)([^<>]+)>$/)?.[1] || config.EMAIL_FROM
  if (!z.email().safeParse(address).success) throw new ConfigurationError(['EMAIL_FROM'])
  if (config.EMAIL_MODE === 'resend') {
    if (!config.RESEND_API_KEY?.startsWith('re_') || config.RESEND_API_KEY.length < 10)
      throw new ConfigurationError(['RESEND_API_KEY'])
    if (/\.(test|localhost|invalid)$/i.test(address)) throw new ConfigurationError(['EMAIL_FROM'])
  } else if (config.EMAIL_MODE === 'smtp') {
    if (!config.SMTP_USER || !config.SMTP_PASSWORD)
      throw new ConfigurationError([!config.SMTP_USER ? 'SMTP_USER' : 'SMTP_PASSWORD'])
    if (/\.(test|localhost|invalid)$/i.test(address)) throw new ConfigurationError(['EMAIL_FROM'])
    if (['localhost', '127.0.0.1', 'mailpit'].includes(config.SMTP_HOST))
      throw new ConfigurationError(['SMTP_HOST'])
  } else if (!['localhost', '127.0.0.1', '::1', 'mailpit'].includes(config.SMTP_HOST)) {
    throw new ConfigurationError(['SMTP_HOST'])
  }
  return config
}
export type Config = ReturnType<typeof parseConfig>
