import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { authRequest } from '../lib/auth'
import { AccountLayout } from './AccountLayout'

export function AccountPage() {
  const navigate = useNavigate()
  const cache = useQueryClient()
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  const session = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => authRequest('get-session', undefined, { signal }),
    retry: false,
    staleTime: 0,
  })

  if (session.isSuccess && !session.data?.user) return <Navigate to="/entrar" replace />

  async function signOut() {
    if (leaving) return
    setLeaving(true)
    setError('')
    try {
      await authRequest('sign-out', {})
      await cache.cancelQueries({ queryKey: ['session'] })
      cache.setQueryData(['session'], null)
      navigate('/', { replace: true })
    } catch (failure) {
      setError(failure.message)
    } finally {
      setLeaving(false)
    }
  }

  return (
    <AccountLayout title="Minha conta">
      {session.isPending && <p role="status" className="account-intro">Carregando sua sessão…</p>}
      {session.isError && (
        <div className="account-links">
          <p role="alert">{session.error.message}</p>
          <button className="btn btn--glass" onClick={() => session.refetch()} disabled={session.isFetching}>Tentar novamente</button>
        </div>
      )}
      {session.isSuccess && session.data?.user && (
        <>
          <dl className="account-details glass glass--sunken">
            <div><dt>Nome</dt><dd>{session.data.user.name}</dd></div>
            <div><dt>E-mail confirmado</dt><dd>{session.data.user.email}</dd></div>
          </dl>
          <div className="account-links">
            <Link to="/">Voltar ao início</Link>
            <button className="btn btn--glass" onClick={signOut} type="button" disabled={leaving} data-cursor="snap">
              {leaving ? 'Saindo…' : 'Sair da conta'}
            </button>
          </div>
          {error && <p className="account-feedback" role="alert">{error}</p>}
        </>
      )}
    </AccountLayout>
  )
}
