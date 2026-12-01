import { dirname, resolve } from 'node:path'
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import staticFiles from '@fastify/static'
import { fromNodeHeaders } from 'better-auth/node'
import { z } from 'zod'
import type { Auth } from './auth.js'
import type { Config } from './config.js'
import { withEmailStatus } from './email/mailer.js'
import { trustedOrigins } from './origins.js'

const mutations = new Set([
  'sign-up/email', 'sign-in/email', 'sign-out', 'request-password-reset', 'reset-password',
  'email-otp/send-verification-otp', 'email-otp/verify-email',
])
const resendBody = z.object({ email: z.email().max(254), type: z.literal('email-verification') }).strict()
const resetBody = z.object({ email: z.email().max(254) }).strict()
const signupBody = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.email().max(254),
  password: z.string().min(10).max(128),
}).strict()

type AppOptions = {
  serveWeb?: boolean
  ready?: () => Promise<unknown>
  allowMutation?: (ip: string, action: string) => Promise<boolean>
}

export async function createApp(config: Config, auth: Auth, options: AppOptions = {}) {
  const origins = trustedOrigins(config)
  const app = Fastify({
    bodyLimit: 16 * 1024,
    trustProxy: config.TRUST_PROXY ? (_address: string, hop: number) => hop === 0 : false,
    logger: config.NODE_ENV !== 'test' && {
      serializers: { req: (req: { method: string; id: string }) => ({ method: req.method, id: req.id }) },
    },
  })
  await app.register(helmet, { contentSecurityPolicy: false })
  await app.register(rateLimit, { global: false })

  app.get('/api/health', async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    try {
      await options.ready?.()
      return { status: 'ok' }
    } catch {
      req.log.error('Banco indisponível ou migração pendente')
      return reply.code(503).send({ status: 'unavailable' })
    }
  })
  app.route({
    method: ['GET', 'POST'],
    url: '/api/auth/*',
    config: { rateLimit: { max: 100, timeWindow: '1 minute' } },
    async handler(req, reply) {
      reply.header('Cache-Control', 'no-store')
      const url = new URL(req.url, config.APP_ORIGIN)
      const action = url.pathname.slice('/api/auth/'.length)
      const read = req.method === 'GET'
      if (read ? action !== 'get-session' && !/^reset-password\/[^/]+$/.test(action) : !mutations.has(action))
        return reply.code(404).send({ code: 'NOT_FOUND' })
      if (!read && !origins.includes(req.headers.origin || ''))
        return reply.code(403).send({ code: 'ORIGIN_NOT_ALLOWED' })

      let body = req.body
      const validator = action === 'sign-up/email' ? signupBody
        : action === 'request-password-reset' ? resetBody
        : action === 'email-otp/send-verification-otp' ? resendBody : null
      if (validator) {
        const parsed = validator.safeParse(body)
        if (!parsed.success) return reply.code(400).send({ code: 'INVALID_INPUT' })
        body = parsed.data
      }
      if (action === 'request-password-reset') {
        // The server owns the destination so reset links always point back to WorldTable.
        body = { ...(body as z.infer<typeof resetBody>), redirectTo: new URL('/redefinir-senha', config.APP_ORIGIN).href }
      }
      if (!read && options.allowMutation && !await options.allowMutation(req.ip, action)) {
        return reply.header('Retry-After', '60').code(429).send({ code: 'TOO_MANY_REQUESTS' })
      }

      const headers = fromNodeHeaders(req.headers)
      headers.set('x-worldtable-client-ip', req.ip)
      headers.delete('content-length')
      const { value: response, failed } = await withEmailStatus(() =>
        auth.handler(new Request(url, {
          method: req.method,
          headers,
          body: !read && body != null ? JSON.stringify(body) : undefined,
        })),
      )

      if (failed) {
        req.log.warn({ action, code: 'EMAIL_DELIVERY_FAILED' }, 'Falha no envio de e-mail')
        if (action === 'request-password-reset') return { status: true }
        return reply.code(503).send({ code: 'EMAIL_DELIVERY_FAILED' })
      }

      reply.code(response.status)
      response.headers.forEach((value, key) => {
        if (!['set-cookie', 'cache-control', 'content-length'].includes(key)) reply.header(key, value)
      })
      const cookies = response.headers.getSetCookie()
      if (cookies.length) reply.header('set-cookie', cookies)
      if (response.ok && action === 'get-session') {
        const data = await response.json() as { user?: { name: string; email: string } } | null
        return reply.send(data?.user ? { user: { name: data.user.name, email: data.user.email } } : 'null')
      }
      if (response.ok && ['sign-up/email', 'sign-in/email'].includes(action))
        return reply.send({ status: true })
      return reply.send(await response.text())
    },
  })

  if (options.serveWeb) {
    const root = resolve('dist')
    await app.register(staticFiles, {
      root,
      index: false,
      cacheControl: false,
      setHeaders(response, file) {
        if (dirname(file) === resolve(root, 'assets')) {
          response.header('Cache-Control', 'public, max-age=31536000, immutable')
        } else if (file.endsWith('index.html')) {
          response.header('Cache-Control', 'no-store')
        }
      },
    })
    app.get('/', async (_req, reply) => reply.sendFile('index.html'))
    app.setNotFoundHandler((req, reply) => {
      const path = req.url.split('?')[0]
      if (req.method !== 'GET' || (path === '/api' || path.startsWith('/api/')) || path.startsWith('/assets/') || path.includes('.'))
        return reply.code(404).send({ code: 'NOT_FOUND' })
      return reply.header('Cache-Control', 'no-store').sendFile('index.html', { cacheControl: false })
    })
  }
  return app
}
