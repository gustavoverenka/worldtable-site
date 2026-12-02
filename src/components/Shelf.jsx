import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { TYPE_LIST, TYPES } from '../lib/categories'
import { useSearch } from '../lib/queries'
import { fadeUp } from '../motion/tokens'
import { FeatureCard } from './ProjectCard'
import { Segmented } from './Segmented'
import { StateMessage } from './StateMessage'
import { Icon } from './Icon'
import { Reveal } from './Page'
import './Shelf.css'

/** Prateleira horizontal "Mais baixados", com troca de categoria. */
export function Shelf() {
  const [type, setType] = useState('mod')
  const { data, isLoading, isError, refetch, isPlaceholderData } = useSearch({ type, sort: 'downloads' }, { limit: 10 })
  const shown = useRef(type)
  if (!isPlaceholderData && data) shown.current = type

  const track = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  function updateEdges() {
    const el = track.current
    if (!el) return
    const start = el.scrollLeft < 8
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8
    setEdges((previous) => previous.start === start && previous.end === end ? previous : { start, end })
  }

  useEffect(updateEdges, [data])

  function scroll(dir) {
    const el = track.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <section className="shelf" aria-labelledby="shelf-title">
      <div className="container shelf__head">
        <Reveal>
          <h2 id="shelf-title" className="section-title">
            Mais baixados
          </h2>
          <p className="section-sub">Os projetos que mais gente instalou, por categoria.</p>
        </Reveal>

        <div className="shelf__controls">
          <Segmented
            variants={fadeUp}
            id="shelf"
            label="Categoria"
            value={type}
            onChange={setType}
            options={TYPE_LIST.map((t) => ({ value: t.id, label: t.label }))}
          />
          <div className="shelf__arrows">
            <motion.button
              type="button"
              className="btn btn--glass btn--icon"
              data-cursor="snap"
              onClick={() => scroll(-1)}
              disabled={edges.start}
              aria-label="Anteriores"
              whileTap={{ scale: 0.9 }}
              animate={{ opacity: edges.start ? 0.4 : 1 }}
            >
              <Icon name="arrowLeft" />
            </motion.button>
            <motion.button
              type="button"
              className="btn btn--glass btn--icon"
              data-cursor="snap"
              onClick={() => scroll(1)}
              disabled={edges.end}
              aria-label="Próximos"
              whileTap={{ scale: 0.9 }}
              animate={{ opacity: edges.end ? 0.4 : 1 }}
            >
              <Icon name="arrowRight" />
            </motion.button>
          </div>
        </div>
      </div>

      {isError ? (
        <div className="container">
          <StateMessage kind="error" onRetry={refetch} />
        </div>
      ) : (
        <div className="shelf__track" ref={track} onScroll={updateEdges} data-loading={isPlaceholderData}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={isLoading ? 'loading' : shown.current}
              className="shelf__row"
              initial="hidden"
              animate="show"
              exit="exit"
            >
              {isLoading
                ? Array.from({ length: 5 }, (_, i) => <ShelfSkeleton key={i} />)
                : data.hits.map((hit, i) => <FeatureCard key={hit.project_id} hit={hit} index={i} scope={`shelf-${shown.current}`} />)}
              {!isLoading && (
                <motion.div
                  className="shelf__more"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { delay: 0.4 } }}
                >
                  <Link to={`/explorar/${shown.current}`} className="shelf__more-link" data-cursor="link">
                    <span className="shelf__more-icon">
                      <Icon name="arrowRight" size={22} />
                    </span>
                    Ver todos os {TYPES[shown.current].label.toLowerCase()}
                  </Link>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}

function ShelfSkeleton() {
  return (
    <div className="feature skeleton glass glass--1" aria-hidden="true" style={{ minHeight: 330 }}>
      <div className="feature__media" />
      <div className="feature__body" style={{ gap: 12, paddingTop: 20 }}>
        <div className="skeleton__bar" style={{ width: '60%', height: 20 }} />
        <div className="skeleton__bar" style={{ width: '90%' }} />
        <div className="skeleton__bar" style={{ width: '70%' }} />
      </div>
    </div>
  )
}
