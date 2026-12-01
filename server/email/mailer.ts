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

function smtpSender(config: Config) {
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
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  return async (to: string, content: ReturnType<typeof renderEmail>) => {
    const result = await transport.sendMail({
      from: config.EMAIL_FROM,
      replyTo: config.EMAIL_REPLY_TO,
      to,
      ...content,
    })
    if (!result.accepted.length || result.rejected.length) throw new Error('SMTP rejected the recipient')
  }
}

function resendSender(config: Config) {
  return async (to: string, content: ReturnType<typeof renderEmail>) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.EMAIL_FROM,
        to: [to],
        reply_to: config.EMAIL_REPLY_TO,
        ...content,
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    // Release the connection without retaining or logging the provider's payload.
    await response.arrayBuffer()
    if (!response.ok) throw new Error('Resend rejected the delivery')
  }
}

export function createMailer(config: Config) {
  const send = config.EMAIL_MODE === 'resend' ? resendSender(config) : smtpSender(config)
  return {
    async send(to: string, kind: EmailKind, value: string) {
      const content = renderEmail(kind, value)
      try {
        await send(to, content)
      } catch {
        const state = deliveries.getStore()
        if (state) state.failed = true
        throw new Error('Não foi possível enviar o e-mail.')
      }
    },
  }
}
