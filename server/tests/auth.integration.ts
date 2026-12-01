import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import { createApp } from '../app.js'
import { createAuth } from '../auth.js'
import { parseConfig } from '../config.js'
import { createDatabase } from '../db/index.js'

test('confirma conta por e-mail e permite redefinir senha uma única vez', async () => {
  const origin = 'http://127.0.0.1:5173'
  const config = parseConfig({ ...process.env, APP_ORIGIN: origin, NODE_ENV: 'test' })
  const local = ['127.0.0.1', 'localhost']
  assert.equal(config.EMAIL_MODE, 'mailpit')
  assert(local.includes(new URL(config.DATABASE_URL).hostname) && local.includes(config.SMTP_HOST))
  const inbox = 'http://127.0.0.1:18025/api/v1'
  const email = `auth-${randomUUID()}@example.test`
  const password = 'Senha de teste original'
  const newPassword = 'Senha de teste atualizada'
  const { db, pool } = createDatabase(config.DATABASE_URL)
  const app = await createApp(config, createAuth(db, config))
  const post = (path: string, payload: object, headers = {}) =>
    app.inject({ method: 'POST', url: `/api/auth/${path}`, headers: { origin, ...headers }, payload })
  const signIn = (password: string) => post('sign-in/email', { email, password })

  async function findMail(subject: string, previous?: string) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const list = await fetch(`${inbox}/messages`).then((response) => response.json()) as {
        messages: { ID: string; Subject: string; To: { Address: string }[] }[]
      }
      const message = list.messages.find((item) => item.ID !== previous &&
        item.Subject.includes(subject) && item.To.some(({ Address }) => Address === email))
      if (message) {
        const mail = await fetch(`${inbox}/message/${message.ID}`).then((response) => response.json()) as { Text: string }
        return { id: message.ID, text: mail.Text }
      }
      await delay(200)
    }
    throw new Error('E-mail de teste não chegou ao Mailpit.')
  }

  try {
    const signup = { email, name: 'Conta de teste', password }
    assert.equal((await post('sign-up/email', signup, { origin: 'https://origem-externa.test' })).statusCode, 403)
    assert.equal((await post('sign-up/email', signup)).statusCode, 200)
    const original = await findMail('código de confirmação')
    const code = original.text.match(/^\d{6}$/m)?.[0]
    assert(code)

    const pending = await signIn(password)
    assert.equal(pending.json().code, 'EMAIL_NOT_VERIFIED')
    assert(!pending.headers['set-cookie'])
    await pool.query('UPDATE verification SET expires_at = now() - interval \'1 minute\' WHERE identifier LIKE $1', [`%${email}`])
    assert.equal((await post('email-otp/verify-email', { email, otp: code })).json().code, 'OTP_EXPIRED')

    assert.equal((await post('email-otp/send-verification-otp', { email, type: 'email-verification' })).statusCode, 200)
    const resent = await findMail('código de confirmação', original.id)
    const newCode = resent.text.match(/^\d{6}$/m)?.[0]
    assert(newCode)
    const wrong = newCode === '123456' ? '654321' : '123456'
    assert.equal((await post('email-otp/verify-email', { email, otp: wrong })).json().code, 'INVALID_OTP')
    assert.equal((await post('email-otp/verify-email', { email, otp: newCode })).statusCode, 200)
    assert((await post('email-otp/verify-email', { email, otp: newCode })).statusCode >= 400)

    const loggedIn = await signIn(password)
    assert.deepEqual(loggedIn.json(), { status: true })
    const cookie = loggedIn.cookies.find((c) => c.name.endsWith('session_token'))
    assert(cookie?.httpOnly)
    const headers = { cookie: `${cookie.name}=${cookie.value}` }
    const session = () => app.inject({ url: '/api/auth/get-session', headers })
    const current = await session()
    assert.equal(current.headers['cache-control'], 'no-store')
    assert.deepEqual(current.json(), { user: { name: 'Conta de teste', email } })

    assert.equal((await post('request-password-reset', { email })).statusCode, 200)
    const mail = await findMail('Redefinir sua senha')
    const resetURL = mail.text.match(/^http[^\s]+\/api\/auth\/reset-password\/[^\s]+$/m)?.[0]
    assert(resetURL)
    const callback = new URL(resetURL)
    const redirect = await app.inject({ url: callback.pathname + callback.search })
    assert.equal(redirect.statusCode, 302)
    const token = new URL(String(redirect.headers.location)).searchParams.get('token')
    assert(token)
    assert.equal((await post('reset-password', { token, newPassword })).statusCode, 200)
    assert((await post('reset-password', { token, newPassword })).statusCode >= 400)
    assert.equal((await session()).json(), null)
    assert.equal((await signIn(password)).statusCode, 401)
    const updated = await signIn(newPassword)
    assert.equal(updated.statusCode, 200)

    const updatedCookie = updated.cookies.find((c) => c.name.endsWith('session_token'))
    assert(updatedCookie)
    const updatedHeaders = { cookie: `${updatedCookie.name}=${updatedCookie.value}` }
    assert.equal((await post('sign-out', {}, updatedHeaders)).statusCode, 200)
    assert.equal((await app.inject({ url: '/api/auth/get-session', headers: updatedHeaders })).json(), null)
  } finally {
    await app.close()
    try {
      await pool.query('DELETE FROM verification WHERE identifier LIKE $1', [`%${email}`])
      await pool.query('DELETE FROM "user" WHERE email = $1', [email])
    } finally {
      await pool.end()
    }
  }
})
