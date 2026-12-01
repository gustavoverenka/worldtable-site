import { createApp } from './app.js'
import { createAuth } from './auth.js'
import { parseConfig } from './config.js'
import { createDatabase } from './db/index.js'

const config = parseConfig(process.env)
const { db, pool } = createDatabase(config.DATABASE_URL)
const app = await createApp(config, createAuth(db, config), { serveWeb: config.NODE_ENV === 'production' })
app.addHook('onClose', () => pool.end())
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void app.close() })
}
await app.listen({ host: config.API_HOST, port: config.API_PORT })
