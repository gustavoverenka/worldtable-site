import { attachDatabasePool, ipAddress } from '@vercel/functions'
import { createApp } from '../server/app.js'
import { createAuth } from '../server/auth.js'
import { ConfigurationError, parseConfig } from '../server/config.js'
import { createDatabase } from '../server/db/index.js'
import { createMutationLimiter } from '../server/rate-limit.js'

async function initialize() {
  const env = process.env
  const hosted = env.VERCEL_ENV !== 'development'
  const config = parseConfig({
    ...env,
    NODE_ENV: hosted ? 'production' : 'development',
    APP_ORIGIN: env.APP_ORIGIN || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`),
    EMAIL_MODE: env.EMAIL_MODE || (hosted ? 'resend' : 'mailpit'),
    TRUST_PROXY: 'false',
  })
  const { pool, db } = createDatabase(config.DATABASE_URL, 4)
  if (hosted) attachDatabasePool(pool)
  return createApp(config, createAuth(db, config), {
    allowMutation: createMutationLimiter(pool, config.BETTER_AUTH_SECRET),
    ready: () => pool.query('SELECT 1 FROM "user" LIMIT 0; SELECT 1 FROM auth_rate_limit LIMIT 0'),
  })
}

let appPromise: ReturnType<typeof initialize> | undefined
const noStore = { 'Cache-Control': 'no-store' }

export default {
  async fetch(request: Request) {
    if (!['GET', 'POST'].includes(request.method))
      return Response.json({ code: 'METHOD_NOT_ALLOWED' }, { status: 405, headers: { ...noStore, Allow: 'GET, POST' } })

    const body = request.body ? Buffer.from(await request.arrayBuffer()) : undefined
    if (body && body.length > 16 * 1024)
      return Response.json({ code: 'PAYLOAD_TOO_LARGE' }, { status: 413, headers: noStore })

    try {
      const url = new URL(request.url)
      if (url.pathname === '/api/backend') {
        const path = url.searchParams.get('__wt_path') || ''
        if (!/^(?:health|downloads|catalog\/(?:[a-z0-9!@$()+,._-]|%[0-9a-f]{2})+\/versions|auth\/[a-z0-9/_-]+)$/i.test(path))
          return Response.json({ code: 'NOT_FOUND' }, { status: 404, headers: noStore })
        url.pathname = `/api/${path}`
      }
      url.searchParams.delete('__wt_path')
      const app = await (appPromise ??= initialize())
      const headers = Object.fromEntries(request.headers)
      delete headers['content-length']
      const result = await app.inject({
        method: request.method as 'GET' | 'POST',
        url: url.pathname + url.search,
        remoteAddress: ipAddress(request) || '0.0.0.0',
        headers,
        payload: body?.length ? body : undefined,
      })
      const outgoing = new Headers(noStore)
      for (const [name, value] of Object.entries(result.headers)) {
        if (value === undefined || ['cache-control', 'connection', 'keep-alive', 'transfer-encoding'].includes(name)) continue
        for (const entry of Array.isArray(value) ? value : [value]) outgoing.append(name, String(entry))
      }
      if (result.statusCode === 200 && url.pathname.startsWith('/api/catalog/') && result.headers['cache-control'])
        outgoing.set('Cache-Control', String(result.headers['cache-control']))
      const hasBody = ![204, 205, 304].includes(result.statusCode)
      return new Response(hasBody ? result.body : null, { status: result.statusCode, headers: outgoing })
    } catch (error) {
      if (error instanceof ConfigurationError) {
        console.error('WorldTable auth configuration invalid:', error.fields.join(', '))
      } else {
        const frames = error instanceof Error
          ? error.stack?.split('\n').filter((line) => /^\s+at /.test(line)).slice(0, 8).join('\n')
          : undefined
        console.error('WorldTable auth function unavailable:', frames || 'UnknownError')
      }
      return Response.json({ code: 'SERVICE_UNAVAILABLE' }, { status: 503, headers: noStore })
    }
  },
}
