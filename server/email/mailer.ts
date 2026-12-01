import { AsyncLocalStorage } from 'node:async_hooks'
import nodemailer from 'nodemailer'
import type { Config } from '../config.js'
import { renderEmail, type EmailKind } from './templates.js'

const deliveries = new AsyncLocalStorage<{ failed: boolean }>()
export async function withEmailStatus<T>(operation: () => Promise<T>) {
  const status = { failed: false }
  const value = await deliveries.run(status, operation)
  return { value, failed: status.failed }
}
export class EmailDeliveryError extends Error {
  statusCode = 503
  constructor(public reason: string) {
    super(
      'Não foi possível enviar o email. Verifique a configuração do remetente e tente novamente.',
    )
    this.name = 'EmailDeliveryError'
  }
}
export function createMailer(config: Config) {
  const transport = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_SECURE,
    requireTLS: config.EMAIL_MODE === 'smtp',
    tls: { minVersion: 'TLSv1.2' },
    auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASSWORD } : undefined,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    logger: false,
    debug: false,
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  function failure(error: unknown) {
    const state = deliveries.getStore()
    if (state) state.failed = true
    const code = (error as { code?: string })?.code
    return new EmailDeliveryError(
      code === 'EAUTH'
        ? 'AUTH_FAILED'
        : code === 'EENVELOPE'
          ? 'RECIPIENT_REJECTED'
          : 'SMTP_UNAVAILABLE',
    )
  }
  return {
    mode: config.EMAIL_MODE,
    async verify() {
      try {
        await transport.verify()
      } catch (error) {
        throw failure(error)
      }
    },
    async send(to: string, kind: EmailKind, value = '') {
      const content = renderEmail(kind, value)
      try {
        const result = await transport.sendMail({
          from: config.EMAIL_FROM,
          replyTo: config.EMAIL_REPLY_TO,
          to,
          ...content,
        })
        if (!result.accepted.length || result.rejected.length)
          throw Object.assign(new Error('Destinatário recusado pelo servidor.'), {
            code: 'EENVELOPE',
          })
        return { messageId: result.messageId, mode: config.EMAIL_MODE }
      } catch (error) {
        throw failure(error)
      }
    },
    close() {
      transport.close()
    },
  }
}
