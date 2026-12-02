import 'dotenv/config'
import { randomBytes, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import handler from '../api/backend.js'
import { createDatabase } from '../server/db/index.js'
import { createMutationLimiter } from '../server/rate-limit.js'

test('a função Vercel confirma contas, preserva cookies e usa o domínio público nos links', async (context) => {
  const database = process.env.DATABASE_URL || ''
  assert(['localhost', '127.0.0.1'].includes(new URL(database).hostname), 'Use o PostgreSQL local de teste.')
  const origin = 'https://worldtable.example'
  const secret = randomBytes(32).toString('base64url')
  process.env.VERCEL_ENV = 'production'
  process.env.VERCEL_PROJECT_PRODUCTION_URL = new URL(origin).host
  delete process.env.APP_ORIGIN
  process.env.BETTER_AUTH_SECRET = secret
  process.env.EMAIL_MODE = 'resend'
  process.env.EMAIL_FROM = 'WorldTable <contas@example.com>'
  process.env.RESEND_API_KEY = 're_test_key_local'

  const { pool } = createDatabase(database)
  const email = `vercel-${randomUUID()}@example.test`
  const password = 'Senha no cenário Vercel'
  const delivered: { to: string[]; subject: string; text: string }[] = []
  const downloadFile = 'https://cdn.modrinth.com/data/abcd1234/versions/version1/example.jar'
  const downloadRequest = { versionId: 'version1', fileHash: 'a'.repeat(128) }
  context.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    if (url === 'https://api.modrinth.com/v2/version/version1') {
      return Response.json({ files: [{ hashes: { sha512: downloadRequest.fileHash }, url: downloadFile }] })
    }
    assert.equal(url, 'https://api.resend.com/emails')
    assert.equal(options.method, 'POST')
    assert.equal(new Headers(options.headers).get('Authorization'), 'Bearer re_test_key_local')
    delivered.push(JSON.parse(String(options.body)))
    return Response.json({ id: 'mail-test' })
  })

  const request = (path: string, body?: object, headers?: Record<string, string>) =>
    handler.fetch(new Request(`${origin}/api/backend?__wt_path=${encodeURIComponent(path)}`, {
      method: body ? 'POST' : 'GET',
      headers: { origin, 'Content-Type': 'application/json', 'x-forwarded-for': '192.0.2.55', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    }))

  try {
    assert.equal((await request('health')).status, 200)
    assert.equal((await request('auth/sign-up/email', { email, name: 'Apresentação', password })).status, 200)
    const code = delivered[0].text.match(/^\d{6}$/m)?.[0]
    assert.equal(delivered[0].to[0], email)
    assert(code)
    assert.equal((await request('auth/email-otp/verify-email', { email, otp: code })).status, 200)

    const login = await request('auth/sign-in/email', { email, password })
    assert.equal(login.status, 200)
    const session = login.headers.getSetCookie().find((cookie) => cookie.includes('session_token='))
    assert.match(session || '', /; Secure/i)
    assert.match(session || '', /; HttpOnly/i)
    const account = await request('auth/get-session', undefined, { cookie: session!.split(';')[0] })
    assert.equal(account.headers.get('Cache-Control'), 'no-store')
    assert.deepEqual(await account.json(), { user: { name: 'Apresentação', email } })

    const denied = await request('downloads', downloadRequest)
    assert.equal(denied.status, 401)
    assert.equal(denied.headers.get('Cache-Control'), 'no-store')
    const download = await request('downloads', downloadRequest, { cookie: session!.split(';')[0] })
    assert.equal(download.status, 200)
    assert.equal(download.headers.get('Cache-Control'), 'no-store')
    assert.deepEqual(await download.json(), { url: downloadFile })

    const issue = await request('auth/request-password-reset', { email })
    assert.equal(issue.status, 200)
    const link = delivered[1].text.match(/^https:\/\/[^\s]+\/api\/auth\/reset-password\/[^\s]+$/m)?.[0]
    assert(link)
    assert.equal(new URL(link).origin, origin)
    const rewritten = new URL(link)
    rewritten.searchParams.set('__wt_path', rewritten.pathname.slice('/api/'.length))
    rewritten.pathname = '/api/backend'
    const redirect = await handler.fetch(new Request(rewritten))
    assert.equal(redirect.status, 302)
    const reset = new URL(redirect.headers.get('Location') || '')
    assert.equal(reset.origin, origin)
    assert.equal(reset.pathname, '/redefinir-senha')
    assert.equal((await request('auth/reset-password', {
      newPassword: 'Senha atualizada na apresentação',
      token: reset.searchParams.get('token'),
    })).status, 200)

    assert.equal((await request('downloads', downloadRequest, { cookie: session!.split(';')[0] })).status, 401)

    const first = createMutationLimiter(pool, secret)
    const second = createMutationLimiter(pool, secret)
    const results = await Promise.all(Array.from({ length: 12 }, (_, index) =>
      (index % 2 ? first : second)('192.0.2.100', 'sign-up/email'),
    ))
    assert.equal(results.filter(Boolean).length, 3)
  } finally {
    try {
      await pool.query('DELETE FROM verification WHERE identifier LIKE $1', [`%${email}`])
      await pool.query('DELETE FROM "user" WHERE email = $1', [email])
    } finally {
      await pool.end()
    }
  }
})
