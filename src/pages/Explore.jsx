import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Page, Reveal } from '../components/Page'
import { ProjectCard } from '../components/ProjectCard'
import { Segmented } from '../components/Segmented'
import { Select } from '../components/Select'
import { StateMessage } from '../components/StateMessage'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { Icon } from '../components/Icon'
import { PixelIcon } from '../components/PixelIcon'
import { SORTS, TYPE_LIST, TYPES, labelLoader } from '../lib/categories'
import { useGameVersions, useInfiniteSearch } from '../lib/queries'
import { useDebounce } from '../hooks/useDebounce'
import { fadeUp, spring } from '../motion/tokens'
import { NotFound } from './NotFound'
import './Explore.css'

/**
 * Explorar uma categoria (/explorar/:type) ou buscar em todas (/busca).
 * Todo o estado dos filtros mora na URL, então dá para compartilhar o link.
 *   q  texto      v  versão do jogo      l  loader      s  ordenação      t  tipo (só em /busca)
 */
export function Explore() {
  const { type: routeType } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

  const isSearch = !routeType
  const type = routeType || params.get('t') || ''
  const q = params.get('q') || ''
  const version = params.get('v') || ''
  const loader = params.get('l') || ''
  const sort = params.get('s') || 'relevance'

  const [text, setText] = useState(q)
  const debounced = useDebounce(text, 300)

  // texto digitado -> URL (sem criar uma entrada de histórico por letra)
  useEffect(() => {
    if (debounced === q) return
    update({ q: debounced }, true)
  }, [debounced]) // eslint-disable-line react-hooks/exhaustive-deps

  // URL -> campo (voltar/avançar no navegador)
  useEffect(() => setText(q), [q])

  const validType = !type || !!TYPES[type]
  const query = useInfiniteSearch({ query: q, type: validType ? type : '', version, loader, sort })
  const versions = useGameVersions()

  if (!validType) return <NotFound />
  const meta = type ? TYPES[type] : null

  function update(patch, replace = false) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next, { replace })
  }

  function changeType(next) {
    const keep = new URLSearchParams(params)
    if (next && TYPES[next] && !TYPES[next].loaders.includes(loader)) keep.delete('l')
    if (isSearch) {
      if (next) keep.set('t', next)
      else keep.delete('t')
      setParams(keep)
    } else {
      keep.delete('t')
      const qs = keep.toString()
      navigate(`/explorar/${next}${qs ? `?${qs}` : ''}`)
    }
  }

  function clearFilters() {
    setText('')
    const next = new URLSearchParams()
    if (isSearch && type) next.set('t', type)
    setParams(next)
  }

  const hits = query.data?.pages.flatMap((p) => p.hits) ?? []
  const total = query.data?.pages[0]?.total_hits ?? 0
  const hasFilters = !!(q || version || loader)
  const loaders = meta?.loaders ?? []

  const typeOptions = [
    ...(isSearch ? [{ value: '', label: 'Tudo' }] : []),
    ...TYPE_LIST.map((t) => ({ value: t.id, label: t.label })),
  ]

  const title = isSearch ? (q ? `“${q}”` : 'Busca') : meta.label

  return (
    <Page title={isSearch ? 'Busca' : meta.label} className="explore">
      <header className="explore__head container">
        <Reveal className="explore__titles">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={type || 'all'}
              className="explore__badge"
              initial={{ opacity: 0, scale: 0.5, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: 20 }}
              transition={spring.lively}
            >
              <PixelIcon name={type || 'logo'} size={34} assemble />
            </motion.span>
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false}>
            <motion.h1
              key={title}
              className="explore__title"
              initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
              transition={{ duration: 0.22 }}
            >
              {title}
            </motion.h1>
          </AnimatePresence>
          <div className="explore__sub">
            <p>
              <AnimatedNumber value={total} className="num explore__count" /> {total === 1 ? 'projeto' : 'projetos'}
            </p>
            {meta && <p className="explore__blurb">{meta.blurb}</p>}
          </div>
        </Reveal>

        <Segmented variants={fadeUp} id="explore-type" label="Categoria" value={type} onChange={changeType} options={typeOptions} />
      </header>

      <div className="explore__toolbar-wrap container">
        <Toolbar
          text={text}
          setText={setText}
          version={version}
          versions={versions.data}
          loader={loader}
          loaders={loaders}
          sort={sort}
          update={update}
          hasFilters={hasFilters}
          clearFilters={clearFilters}
          placeholder={meta ? `Buscar em ${meta.label.toLowerCase()}` : 'Buscar em tudo'}
        />
      </div>

      <section className="container explore__results" aria-label="Resultados" aria-busy={query.isFetching}>
        {query.isError ? (
          <StateMessage kind="error" error={query.error} onRetry={() => query.refetch()} />
        ) : query.isLoading ? (
          <div className="grid">
            {Array.from({ length: 12 }, (_, i) => (
              <CardSkeleton key={i} index={i} />
            ))}
          </div>
        ) : hits.length === 0 ? (
          <StateMessage kind="empty" onAction={hasFilters ? clearFilters : undefined} />
        ) : (
          <>
            <motion.div className="grid" data-stale={query.isPlaceholderData}>
              <AnimatePresence mode="popLayout" initial={false}>
                {hits.map((hit, i) => (
                  <ProjectCard key={hit.project_id} hit={hit} index={i % 24} scope="grid" />
                ))}
              </AnimatePresence>
            </motion.div>
            <LoadMore query={query} />
          </>
        )}
      </section>
    </Page>
  )
}

function Toolbar({ text, setText, version, versions, loader, loaders, sort, update, hasFilters, clearFilters, placeholder }) {
  const versionOptions = [{ value: '', label: 'Todas' }, ...(versions || []).slice(0, 60).map((v) => ({ value: v, label: v }))]

  return (
    <motion.div
      className="toolbar glass glass--2"
      variants={{
        hidden: { opacity: 0, y: 12 },
        show: { opacity: 1, y: 0, transition: spring.smooth },
        exit: { opacity: 0 },
      }}
      style={{ borderRadius: 22 }}
    >
      <label className="toolbar__search">
        <Icon name="search" size={18} />
        <span className="sr-only">Buscar</span>
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} enterKeyHint="search" />
        <AnimatePresence>
          {text && (
            <motion.button
              type="button"
              className="toolbar__clear-text"
              onClick={() => setText('')}
              aria-label="Apagar texto"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={spring.snappy}
            >
              <Icon name="close" size={14} />
            </motion.button>
          )}
        </AnimatePresence>
      </label>

      <div className="toolbar__filters">
        <Select label="Versão" value={version} options={versionOptions} onChange={(v) => update({ v })} />

        {loaders.length > 0 && (
          <div className="toolbar__loaders" role="group" aria-label="Loader">
            {loaders.map((l) => {
              const on = loader === l
              return (
                <motion.button
                  key={l}
                  type="button"
                  layout
                  className="loader-chip"
                  data-on={on}
                  aria-pressed={on}
                  onClick={() => update({ l: on ? '' : l })}
                  whileTap={{ scale: 0.92 }}
                  transition={spring.snappy}
                >
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span
                        className="loader-chip__check"
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 16, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={spring.snappy}
                      >
                        <Icon name="check" size={14} strokeWidth={2.4} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {labelLoader(l)}
                </motion.button>
              )
            })}
          </div>
        )}

        <div className="toolbar__end">
          <AnimatePresence>
            {hasFilters && (
              <motion.button
                type="button"
                className="btn toolbar__reset"
                onClick={clearFilters}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={spring.snappy}
              >
                Limpar filtros
              </motion.button>
            )}
          </AnimatePresence>
          <Select label="Ordem" value={sort} options={SORTS.map((s) => ({ value: s.id, label: s.label }))} onChange={(s) => update({ s: s === 'relevance' ? '' : s })} align="end" />
        </div>
      </div>
    </motion.div>
  )
}

function LoadMore({ query }) {
  const sentinel = useRef(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query

  useEffect(() => {
    if (!hasNextPage || !sentinel.current) return
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && !isFetchingNextPage && fetchNextPage(),
      { rootMargin: '600px 0px' },
    )
    io.observe(sentinel.current)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  if (!hasNextPage) {
    return <p className="explore__end">Você chegou ao fim da lista.</p>
  }

  return (
    <div ref={sentinel} className="explore__more">
      <button type="button" className="btn btn--glass" data-cursor="snap" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
        {isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
      </button>
    </div>
  )
}

function CardSkeleton({ index }) {
  return (
    <motion.div
      className="skeleton glass glass--1"
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { delay: index * 0.03 } }}
      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <div className="skeleton__bar" style={{ width: 56, height: 56, borderRadius: 12 }} />
        <div style={{ flex: 1, display: 'grid', gap: 8 }}>
          <div className="skeleton__bar" style={{ width: '70%', height: 16 }} />
          <div className="skeleton__bar" style={{ width: '40%' }} />
        </div>
      </div>
      <div className="skeleton__bar" style={{ width: '95%' }} />
      <div className="skeleton__bar" style={{ width: '80%' }} />
    </motion.div>
  )
}
