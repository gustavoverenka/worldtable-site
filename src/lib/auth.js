const errors = {
  INVALID_INPUT: 'Confira os dados informados.',
  INVALID_EMAIL: 'Informe um e-mail válido.',
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
  INVALID_OTP: 'O código informado não confere.',
  OTP_EXPIRED: 'O código expirou. Solicite outro abaixo.',
  TOO_MANY_ATTEMPTS: 'Limite de tentativas atingido. Solicite outro código.',
  INVALID_TOKEN: 'Este link expirou ou já foi usado. Solicite outro.',
  PASSWORD_TOO_SHORT: 'Use pelo menos 10 caracteres.',
  PASSWORD_TOO_LONG: 'Use até 128 caracteres.',
  EMAIL_DELIVERY_FAILED: 'O envio do e-mail falhou. Tente novamente em instantes.',
  ORIGIN_NOT_ALLOWED: 'Abra o site pelo endereço oficial e tente novamente.',
}

export async function authRequest(path, body, { signal } = {}) {
  let response
  try {
    response = await fetch(`/api/auth/${path}`, {
      signal,
      cache: 'no-store',
      credentials: 'same-origin',
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Conexão indisponível. Tente novamente.')
  }
  const data = await response.json().catch(() => undefined)
  if (!response.ok || data === undefined) {
    const message = response.status === 429
      ? 'Muitas tentativas. Aguarde um minuto e tente novamente.'
      : errors[data?.code] || 'O serviço de conta está temporariamente indisponível.'
    throw Object.assign(new Error(message), { code: data?.code })
  }
  return data
}

export function projectReturnPath(value) {
  if (!value?.startsWith('/projeto/')) return null
  const local = 'https://worldtable.invalid'
  try {
    const url = new URL(value, local)
    if (url.origin !== local || !/^\/projeto\/[^/]+$/.test(url.pathname)) return null
    return url.pathname + (url.searchParams.get('aba') === 'versoes' ? '?aba=versoes' : '')
  } catch {
    return null
  }
}

export function authLink(path, returnTo) {
  return returnTo ? path + '?' + new URLSearchParams({ voltar: returnTo }) : path
}

export function pendingEmail(value) {
  try {
    const key = 'wt-pending-email'
    if (value === undefined) return sessionStorage.getItem(key) || ''
    if (value) sessionStorage.setItem(key, value)
    else sessionStorage.removeItem(key)
  } catch {
    return ''
  }
}
