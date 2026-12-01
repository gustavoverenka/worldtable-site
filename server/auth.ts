import { createHmac } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { createMailer } from './email/mailer.js'
import type { Config } from './config.js'
import type { Database } from './db/index.js'
import * as schema from './db/schema.js'
import { trustedOrigins } from './origins.js'

export function createAuth(db: Database, config: Config) {
  const mail = createMailer(config)
  const auth = betterAuth({
    baseURL: config.APP_ORIGIN,
    secret: config.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'pg', schema, transaction: true }),
    trustedOrigins: trustedOrigins(config),
    disabledPaths: [
      '/verify-email',
      '/sign-in/email-otp',
      '/email-otp/request-password-reset',
      '/forget-password/email-otp',
      '/email-otp/reset-password',
    ],
    plugins: [
      emailOTP({
        overrideDefaultEmailVerification: true,
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 5,
        storeOTP: {
          hash: async (code) => createHmac('sha256', config.BETTER_AUTH_SECRET)
            .update('worldtable:email-confirmation:')
            .update(code)
            .digest('hex'),
        },
        resendStrategy: 'rotate',
        disableSignUp: true,
        rateLimit: { window: 60, max: 10 },
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type !== 'email-verification') throw new Error('Tipo de código não habilitado.')
          await mail.send(email, 'verification', otp)
        },
      }),
    ],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 15 * 60,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      onExistingUserSignUp: async ({ user }, request): Promise<void> => {
        // A retry must deliver a code for an unfinished signup, without replacing its password.
        if (!user.emailVerified) {
          await auth.api.sendVerificationOTP({
            body: { email: user.email, type: 'email-verification' },
            headers: request?.headers,
          })
        }
      },
      sendResetPassword: async ({ user, url }) => {
        await mail.send(user.email, 'password-reset', url)
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: false },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ['x-worldtable-client-ip'] },
      useSecureCookies: config.NODE_ENV === 'production',
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 20,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 3 },
        '/request-password-reset': { window: 60, max: 3 },
        '/send-verification-email': { window: 60, max: 3 },
        '/email-otp/send-verification-otp': { window: 60, max: 3 },
        '/email-otp/verify-email': { window: 60, max: 10 },
      },
    },
  })
  return auth
}
export type Auth = ReturnType<typeof createAuth>
