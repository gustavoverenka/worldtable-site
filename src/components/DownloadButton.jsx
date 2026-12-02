import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { authLink } from '../lib/auth'
import { formatBytes } from '../lib/format'
import { spring } from '../motion/tokens'
import { Icon } from './Icon'

const errors = {
  403: 'Abra o site pelo endereço oficial e tente novamente.',
  404: 'Arquivo indisponível. Escolha outra versão.',
  429: 'Muitos pedidos. Aguarde um minuto e tente novamente.',
}

export function DownloadButton({ version, variant = 'primary', compact = false, label = 'Baixar' }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const currentRequest = useRef(null)
  const file = version?.files?.find((item) => item.primary) || version?.files?.[0]

  useEffect(() => () => currentRequest.current?.abort(), [])

  useEffect(() => {
    if (status !== 'done') return
    const id = setTimeout(() => setStatus(''), 2600)
    return () => clearTimeout(id)
  }, [status])

  async function download() {
    if (currentRequest.current || !file) return
    const controller = new AbortController()
    currentRequest.current = controller
    setStatus('pending')
    setError('')

    try {
      const response = await fetch('/api/downloads', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId: version.id, fileHash: file.hashes.sha512 }),
      })

      if (response.status === 401) {
        const returnTo = location.pathname + (compact ? '?aba=versoes' : '')
        navigate(authLink('/entrar', returnTo), { state: { fromDownload: true } })
        return
      }

      if (!response.ok) throw new Error(errors[response.status] || 'Não foi possível iniciar o download. Tente novamente.')
      const { url } = await response.json()
      if (new URL(url).origin !== 'https://cdn.modrinth.com')
        throw new Error('O endereço do arquivo está indisponível.')

      window.location.assign(url)
      setStatus('done')
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof TypeError ? 'Não foi possível iniciar o download. Tente novamente.' : failure.message)
        setStatus('')
      }
    } finally {
      currentRequest.current = null
    }
  }

  const done = status === 'done'
  const pending = status === 'pending'
  const text = pending ? 'Preparando…' : done ? 'Download iniciado' : label

  return (
    <div className="download-control">
      <motion.button
        type="button"
        className={`btn btn--${variant === 'primary' ? 'primary' : 'glass'} dl-btn`}
        data-cursor="snap"
        data-done={done}
        disabled={!file || pending}
        aria-busy={pending}
        onClick={download}
        aria-label={compact && file ? `${label} ${file.filename}` : undefined}
        title={file ? `${file.filename} (${formatBytes(file.size)})` : undefined}
        whileTap={{ scale: 0.95 }}
        transition={spring.snappy}
      >
        <span className="dl-btn__icon">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={done ? 'check' : 'arrow'} initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ display: 'grid' }}>
              <Icon name={done ? 'check' : 'download'} />
            </motion.span>
          </AnimatePresence>
        </span>
        {(!compact || !file) && <span>{file ? text : 'Sem arquivo'}</span>}
      </motion.button>
      {error && <span className="download-control__error" role="alert">{error}</span>}
    </div>
  )
}