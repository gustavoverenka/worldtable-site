import { dirname, resolve } from 'node:path'
import staticFiles from '@fastify/static'
import { createApp } from './app.js'
import { createAuth } from './auth.js'
import { parseConfig } from './config.js'
import { createDatabase } from './db/index.js'

const config = parseConfig(process.env)
const { db, pool } = createDatabase(config.DATABASE_URL)
const app = await createApp(config, createAuth(db, config))

if (config.NODE_ENV === 'production') {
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

app.addHook('onClose', () => pool.end())
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void app.close() })
}
await app.listen({ host: config.API_HOST, port: config.API_PORT })
