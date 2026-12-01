import { useEffect, useId, useRef } from 'react'
import { useNavigate, useParams } from 'react-router'
import { motion } from 'motion/react'
import { Page } from '../components/Page'
import { ProjectView, projectFromHit } from '../components/ProjectView'
import { StateMessage } from '../components/StateMessage'
import { Icon } from '../components/Icon'
import { useProject } from '../lib/queries'
import { fadeUp, spring } from '../motion/tokens'
import './Project.css'

function useMergedProject(slug, hit) {
  const placeholder = projectFromHit(hit)
  const query = useProject(slug, placeholder)
  const project = query.data ? { author: hit?.author, ...query.data } : null
  return { ...query, project, loading: query.isPlaceholderData || query.isLoading }
}

/**
 * Folha de projeto, aberta por cima da página.
 * Quando vem de um card (layoutKey), a folha NASCE do card: mesmo layoutId
 * no contêiner, no ícone e no título.
 */
export function ProjectSheet({ slug, hit, layoutKey, background }) {
  const navigate = useNavigate()
  const titleId = useId()
  const panel = useRef(null)
  const { project, loading, isError, error, refetch } = useMergedProject(slug, hit)

  function close() {
    navigate(`${background.pathname}${background.search || ''}`, { replace: true, state: background.state })
  }

  useEffect(() => {
    const prevFocus = document.activeElement
    const { overflow, paddingRight } = document.body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    document.body.style.paddingRight = `${scrollbar}px`
    panel.current?.focus({ preventScroll: true })

    function onKey(e) {
      if (e.key === 'Escape') close()
      // mantém o Tab dentro da folha
      if (e.key === 'Tab' && panel.current) {
        const items = panel.current.querySelectorAll('a[href], button:not([disabled]), input, [tabindex="0"]')
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
      prevFocus?.focus?.({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Links internos (dependências) continuam abrindo como folha sobre o mesmo fundo
  const linkState = { backgroundLocation: background }

  return (
    <div className="sheet-layer">
      <motion.div
        className="sheet-scrim"
        onClick={close}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.25 } }}
        transition={{ duration: 0.3 }}
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="sheet glass glass--3 grain"
        layoutId={layoutKey ? `card-${layoutKey}` : undefined}
        initial={layoutKey ? undefined : { opacity: 0, y: 60, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={layoutKey ? undefined : { opacity: 0, y: 40, scale: 0.98, transition: { duration: 0.2 } }}
        transition={spring.morph}
        style={{ borderRadius: 32 }}
      >
        <div className="sheet__scroll" key={slug}>
          {project ? (
            <ProjectView project={project} loading={loading} layoutKey={layoutKey} linkState={linkState} titleId={titleId} />
          ) : isError ? (
            <div className="sheet__state">
              <StateMessage kind={error?.status === 404 ? 'notFound' : 'error'} error={error} onRetry={error?.status === 404 ? close : refetch} action={error?.status === 404 ? 'Fechar' : undefined} />
            </div>
          ) : (
            <SheetLoading titleId={titleId} />
          )}
        </div>

        <motion.button
          type="button"
          className="btn btn--glass btn--icon sheet__close"
          data-cursor="snap"
          onClick={close}
          aria-label="Fechar"
          initial={{ opacity: 0, scale: 0.6, rotate: -90 }}
          animate={{ opacity: 1, scale: 1, rotate: 0, transition: { ...spring.lively, delay: 0.2 } }}
          exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.1 } }}
          whileTap={{ scale: 0.9 }}
        >
          <Icon name="close" />
        </motion.button>
      </motion.div>
    </div>
  )
}

function SheetLoading({ titleId }) {
  return (
    <div className="pv" aria-busy="true">
      <h1 id={titleId} className="sr-only">
        Carregando projeto
      </h1>
      <div className="pv__head">
        <div className="skeleton__bar" style={{ width: 104, height: 104, borderRadius: 26 }} />
        <div style={{ flex: 1, display: 'grid', gap: 14 }}>
          <div className="skeleton__bar" style={{ width: '50%', height: 40 }} />
          <div className="skeleton__bar" style={{ width: '80%' }} />
        </div>
      </div>
    </div>
  )
}

/** Projeto aberto pelo link direto: página inteira. */
export function ProjectPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { project, loading, isError, error, refetch } = useMergedProject(slug)

  return (
    <Page title={project?.title || 'Projeto'}>
      <div className="container">
        <motion.div className="project-page glass glass--2 grain" variants={fadeUp} style={{ borderRadius: 32 }}>
          {project ? (
            <ProjectView project={project} loading={loading} />
          ) : isError ? (
            <StateMessage
              kind={error?.status === 404 ? 'notFound' : 'error'}
              error={error}
              onRetry={error?.status === 404 ? () => navigate('/') : refetch}
            />
          ) : (
            <SheetLoading />
          )}
        </motion.div>
      </div>
    </Page>
  )
}
