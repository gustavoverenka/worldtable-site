import assert from 'node:assert/strict'
import test from 'node:test'
import { createApp } from '../app.js'
import type { Auth } from '../auth.js'
import { parseConfig } from '../config.js'

const origin = 'http://localhost:5173'
const digest = 'a'.repeat(128)
const fileUrl = 'https://cdn.modrinth.com/data/abcd1234/versions/version1/example.jar'
const version = {
  id: 'version1', name: 'Exemplo', version_number: '1.0', version_type: 'release',
  game_versions: ['1.21.1'], loaders: ['fabric'], date_published: '2026-11-01', downloads: 12,
  dependencies: [{ project_id: null, dependency_type: 'embedded', file_name: 'foo.jar' }],
  files: [{ url: fileUrl, filename: 'example.jar', hashes: { sha512: digest }, size: 28, primary: true }],
}

test('o catálogo não entrega URLs e o download exige sessão verificada', async (context) => {
  const calls: string[] = []
  let upstreamUrl = fileUrl
  let upstreamStatus = 200
  context.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url)
    if (upstreamStatus !== 200) return new Response(null, { status: upstreamStatus })
    if (url.endsWith('/project/exemplo/version')) return Response.json([version])
    assert.equal(url, 'https://api.modrinth.com/v2/version/version1')
    return Response.json({ files: [{ ...version.files[0], url: upstreamUrl }] })
  })

  const config = parseConfig({
    NODE_ENV: 'test', APP_ORIGIN: origin, BETTER_AUTH_SECRET: 'only-for-local-tests-1234567890123456',
    DATABASE_URL: 'postgres://test:test@localhost/test', EMAIL_FROM: 'test@example.test',
  })
  const auth = {
    api: {
      getSession: async ({ headers }: { headers: Headers }) => {
        if (headers.get('cookie') === 'session=confirmed') return { user: { emailVerified: true } }
        if (headers.get('cookie') === 'session=unconfirmed') return { user: { emailVerified: false } }
        return null
      },
    },
  } as Auth
  const app = await createApp(config, auth)
  context.after(() => app.close())

  const download = (cookie?: string, payload: object = { versionId: 'version1', fileHash: digest }, requestOrigin = origin) =>
    app.inject({ method: 'POST', url: '/api/downloads', headers: { origin: requestOrigin, ...(cookie && { cookie }) }, payload })

  const list = await app.inject('/api/catalog/exemplo/versions')
  assert.equal(list.statusCode, 200)
  assert.match(String(list.headers['cache-control']), /s-maxage=300/)
  const [metadata] = list.json()
  assert.equal(metadata.files[0].url, undefined)
  assert.equal(metadata.files[0].hashes.sha512, digest)
  assert.equal(list.body.includes(fileUrl), false)

  for (const cookie of [undefined, 'session=expired', 'session=unconfirmed']) {
    const denied = await download(cookie)
    assert.equal(denied.statusCode, 401)
    assert.equal(denied.headers['cache-control'], 'no-store')
    assert.deepEqual(denied.json(), { code: 'LOGIN_REQUIRED' })
  }
  assert.equal((await download('session=confirmed', undefined, 'https://example.net')).statusCode, 403)
  assert.equal((await download('session=confirmed', { versionId: 'version1', fileHash: digest, url: fileUrl })).statusCode, 400)
  assert.equal(calls.length, 1)

  const allowed = await download('session=confirmed')
  assert.equal(allowed.statusCode, 200)
  assert.equal(allowed.headers['cache-control'], 'no-store')
  assert.deepEqual(allowed.json(), { url: fileUrl })
  assert.equal((await download('session=confirmed', { versionId: 'version1', fileHash: 'b'.repeat(128) })).statusCode, 404)

  upstreamUrl = 'https://cdn.modrinth.com.example.net/data/abcd1234/versions/version1/example.jar'
  assert.equal((await download('session=confirmed')).statusCode, 502)
  upstreamStatus = 429
  assert.equal((await app.inject('/api/catalog/exemplo/versions')).statusCode, 502)
  assert.equal((await download('session=confirmed')).statusCode, 502)
})