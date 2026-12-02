import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Icon } from '../components/Icon'
import { authLink, authRequest, pendingEmail, projectReturnPath } from '../lib/auth'
import { AccountLayout } from './AccountLayout'

const modes = {
  entrar: { title: 'Entrar na sua conta', action: 'Entrar', icon: 'user' },
  'criar-conta': { title: 'Criar conta', action: 'Criar conta', icon: 'user',
    intro: 'Confirme seu endereço de e-mail para ativar sua conta WorldTable.' },
  'verificar-email': { title: 'Confirme seu e-mail', action: 'Confirmar e-mail', icon: 'mail',
    intro: 'Use o código de seis dígitos que chegou ao seu e-mail. Ele vale por 5 minutos.' },
  'recuperar-senha': { title: 'Recuperar senha', action: 'Enviar link', icon: 'key',
    intro: 'Informe seu e-mail para receber um link de redefinição.' },
  'redefinir-senha': { title: 'Escolher nova senha', action: 'Salvar nova senha', icon: 'key' },
}

export function AuthPage() {
  const location = useLocation()
  return <AuthForm key={location.pathname} mode={location.pathname.slice(1)} location={location} />
}

function AuthForm({ mode, location }) {
  const { title, intro, action, icon } = modes[mode]
  const navigate = useNavigate()
  const cache = useQueryClient()
  const signup = mode === 'criar-conta'
  const verify = mode === 'verificar-email'
  const recover = mode === 'recuperar-senha'
  const reset = mode === 'redefinir-senha'
  const login = mode === 'entrar'
  const search = new URLSearchParams(location.search)
  const returnTo = projectReturnPath(search.get('voltar'))
  const token = search.get('token')
  const invalidLink = reset && (!token || search.has('error'))
  const [email, setEmail] = useState(() => location.state?.email || (verify ? pendingEmail() : ''))
  const [otp, setOtp] = useState('')
  const [pending, setPending] = useState('')
  const [feedback, setFeedback] = useState(() => location.state?.feedback)
  const [resendAt, setResendAt] = useState(() => location.state?.sentAt ? location.state.sentAt + 30000 : 0)
  const [seconds, setSeconds] = useState(0)
  const emailField = useRef(null)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!resendAt) return
    function tick() {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000))
      setSeconds(remaining)
      if (!remaining) setResendAt(0)
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [resendAt])

  function openVerification(address, state) {
    pendingEmail(address)
    navigate(authLink('/verificar-email', returnTo), { replace: signup, state: { email: address, ...state } })
  }

  async function run(kind, operation) {
    if (inFlight.current) return
    inFlight.current = true
    setPending(kind)
    setFeedback(undefined)
    try {
      await operation()
    } catch (error) {
      if (login && error.code === 'EMAIL_NOT_VERIFIED') {
        openVerification(email.trim(), { feedback: { text: 'Confirme seu e-mail para entrar. Se precisar, solicite outro código.' } })
      } else if (signup && error.code === 'EMAIL_DELIVERY_FAILED') {
        openVerification(email.trim(), { feedback: { error: true, text: 'O envio falhou. Use “Reenviar código” para tentar novamente.' } })
      } else {
        setFeedback({ error: true, text: error.message })
      }
    } finally {
      inFlight.current = false
      setPending('')
    }
  }

  function submit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const address = email.trim()
    const password = values.get('password')
    void run('submit', async () => {
      switch (mode) {
        case 'criar-conta':
          await authRequest('sign-up/email', { name: values.get('name'), email: address, password })
          openVerification(address, { sentAt: Date.now() })
          break
        case 'verificar-email':
          await authRequest('email-otp/verify-email', { email: address, otp })
          pendingEmail('')
          navigate(authLink('/entrar', returnTo), { replace: true, state: { email: address, feedback: { text: 'E-mail confirmado. Agora entre com sua senha.' } } })
          break
        case 'recuperar-senha':
          await authRequest('request-password-reset', { email: address })
          setFeedback({ text: 'Se este e-mail estiver cadastrado, você receberá um link. Confira também a caixa de spam.' })
          break
        case 'redefinir-senha':
          await authRequest('reset-password', { token, newPassword: password })
          cache.removeQueries({ queryKey: ['session'] })
          navigate(authLink('/entrar', returnTo), { replace: true, state: { feedback: { text: 'Senha alterada. Entre com a nova senha.' } } })
          break
        default:
          await authRequest('sign-in/email', { email: address, password })
          await cache.cancelQueries({ queryKey: ['session'] })
          cache.removeQueries({ queryKey: ['session'] })
          navigate(returnTo || '/conta', { replace: true })
      }
    })
  }

  function resend() {
    if (resendAt || !emailField.current.reportValidity()) return
    void run('resend', async () => {
      const address = email.trim()
      await authRequest('email-otp/send-verification-otp', { email: address, type: 'email-verification' })
      pendingEmail(address)
      setOtp('')
      setResendAt(Date.now() + 30000)
      setFeedback({ text: 'Use o código mais recente. Confira também a caixa de spam.' })
    })
  }

  return (
    <AccountLayout title={title} intro={login && returnTo ? 'Entre para baixar arquivos. Depois, você volta ao projeto.' : intro} icon={icon}>
      {invalidLink ? (
        <p className="account-feedback" role="alert">
          Este link expirou ou é inválido. <Link to="/recuperar-senha">Solicitar outro link</Link>
        </p>
      ) : (
        <form onSubmit={submit} className="account-form" aria-busy={!!pending}>
          <fieldset disabled={!!pending}>
            {signup && <label>Nome<input name="name" autoComplete="name" maxLength={60} required /></label>}
            {!reset && (
              <label>E-mail
                <input ref={emailField} name="email" type="email" autoComplete={login ? 'username' : 'email'}
                  value={email} onChange={(event) => { setEmail(event.target.value); setOtp('') }}
                  maxLength={254} required />
              </label>
            )}
            {verify && (
              <label>Código de confirmação
                <input className="account-code" name="code" type="text" autoComplete="one-time-code"
                  inputMode="numeric" pattern="[0-9]{6}" placeholder="000000" value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} required />
              </label>
            )}
            {(login || signup || reset) && (
              <div className="account-field">
                <label htmlFor="account-password">Senha</label>
                <input id="account-password" name="password" type="password" autoComplete={login ? 'current-password' : 'new-password'}
                  minLength={login ? undefined : 10} maxLength={128} required
                  aria-describedby={login ? undefined : 'password-hint'} />
                {!login && <small id="password-hint">Use pelo menos 10 caracteres.</small>}
              </div>
            )}
            <button type="submit" className="btn btn--primary account-submit" data-cursor="snap">
              {pending === 'submit' ? 'Aguarde…' : action}<Icon name="arrowRight" size={18} />
            </button>
          </fieldset>
        </form>
      )}
      {feedback && (
        <p className="account-feedback" role={feedback.error ? 'alert' : 'status'}>
          {feedback.text}
          {reset && feedback.error && <> <Link to="/recuperar-senha">Solicitar outro link</Link></>}
        </p>
      )}
      <div className="account-links">
        {login ? <>
          <Link to={authLink('/recuperar-senha', returnTo)} state={{ email }}>Esqueci minha senha</Link>
          <Link to={authLink('/criar-conta', returnTo)} state={{ email }}>Criar conta</Link>
        </> : <Link to={authLink('/entrar', returnTo)} state={{ email }}>Voltar para entrar</Link>}
        {verify && (
          <button className="btn btn--glass" type="button" onClick={resend} disabled={!!pending || !!resendAt}>
            {pending === 'resend' ? 'Enviando…' : resendAt ? `Reenviar em ${seconds || 30}s` : 'Reenviar código'}
          </button>
        )}
      </div>
    </AccountLayout>
  )
}
