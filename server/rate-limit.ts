import { createHmac } from 'node:crypto'
import type { Pool } from 'pg'

const limits: Record<string, number> = {
  'sign-up/email': 3,
  'sign-in/email': 5,
  'request-password-reset': 3,
  'reset-password': 10,
  'email-otp/send-verification-otp': 3,
  'email-otp/verify-email': 10,
  'sign-out': 20,
}

export function createMutationLimiter(pool: Pool, secret: string) {
  return async (ip: string, action: string) => {
    const key = createHmac('sha256', secret).update(`rate:${action}:${ip}`).digest('hex')
    const result = await pool.query(
      `INSERT INTO auth_rate_limit AS current (key, count, expires_at)
       VALUES ($1, 1, now() + interval '1 minute')
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN current.expires_at <= now() THEN 1 ELSE current.count + 1 END,
         expires_at = CASE WHEN current.expires_at <= now() THEN EXCLUDED.expires_at ELSE current.expires_at END
       WHERE current.expires_at <= now() OR current.count < $2`,
      [key, limits[action] ?? 10],
    )
    return result.rowCount === 1
  }
}
