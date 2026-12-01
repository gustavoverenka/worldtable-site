import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useDebounce } from '../hooks/useDebounce'
import { useSearch } from '../lib/queries'
import { TYPE_LIST, typeOfHit } from '../lib/categories'
import { formatCompact } from '../lib/format'
import { spring } from '../motion/tokens'
import { Icon } from './Icon'
import { PixelIcon } from './PixelIcon'
import { ProjectIcon } from './ProjectIcon'
import './Spotlight.css'

/**
 * Busca rápida (⌘K / Ctrl+K / "/").
 * Sem texto: atalhos para as categorias. Com texto: resultados ao vivo.
 */
export function Spotlight({ open, onClose }) {
  return <AnimatePresence>{open && <SpotlightPanel onClose={onClose} />}</AnimatePresence>
}

function SpotlightPanel({ onClose }) {
  const navigate = useNavigate()
  const location = useLocation()
  const inputRef = useRef(null)
  const listId = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const debounced = useDebounce(query.trim(), 220)
  const searching = debounced.length > 0

  const { data, isFetching, isError } = useSearch({ query: debounced }, { limit: 7, enabled: searching })

  const items = searching
    ? (data?.hits || []).map((hit) => ({ kind: 'project', key: hit.project_id, hit }))
    : TYPE_LIST.map((t) => ({ kind: 'type', key: t.id, type: t }))

  // +1: a última opção é "ver todos os resultados"
  const count = searching ? items.length + 1 : items.length

  useEffect(() => {
    setActive(0)
  }, [debounced])

  useEffect(() => {
    const prev = document.activeElement
    inputRef.current?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      prev?.focus?.()
    }
  }, [])

  function go(index) {
    const background = location.state?.backgroundLocation || location
    if (searching && index === items.length) {
      navigate(`/busca?q=${encodeURIComponent(debounced)}`)
    } else {
      const item = items[index]
      if (!item) return
      if (item.kind === 'type') navigate(`/explorar/${item.type.id}`)
      else navigate(`/projeto/${item.hit.slug}`, { state: { backgroundLocation: background, hit: item.hit } })
    }
    onClose()
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % count)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + count) % count)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (searching && !items.length) {
        navigate(`/busca?q=${encodeURIComponent(debounced)}`)
        onClose()
      } else {
        go(active)
      }
    }
  }

  return (
    <div className="spotlight" role="presentation">
      <motion.div
        className="spotlight__scrim"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar no Worldtable"
        className="spotlight__panel glass glass--3"
        initial={{ opacity: 0, scale: 0.94, y: -16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -8, transition: { duration: 0.14 } }}
        transition={spring.smooth}
        style={{ borderRadius: 24 }}
        onKeyDown={onKeyDown}
      >
        <div className="spotlight__field">
          <Icon name="search" size={20} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar mods, modpacks, texturas, plugins…"
            aria-label="Buscar"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={`${listId}-${active}`}
            autoComplete="off"
            spellCheck="false"
          />
          <AnimatePresence>
            {isFetching && (
              <motion.span
                className="spotlight__spinner"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
              />
            )}
          </AnimatePresence>
          <span className="kbd">Esc</span>
        </div>

        <div className="spotlight__body">
          <p className="spotlight__caption">
            {!searching
              ? 'Ir para uma categoria'
              : isError
                ? 'Não foi possível buscar agora. Verifique sua conexão.'
                : data && !items.length
                  ? `Nada encontrado para “${debounced}”.`
                  : 'Projetos'}
          </p>

          <ul id={listId} role="listbox" className="spotlight__list">
            <AnimatePresence initial={false} mode="popLayout">
              {items.map((item, i) => (
                <motion.li
                  key={item.key}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={active === i}
                  className="spotlight__item"
                  onPointerMove={() => setActive(i)}
                  onClick={() => go(i)}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { ...spring.smooth, delay: i * 0.025 } }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                >
                  {active === i && <motion.span layoutId="spotlight-active" className="spotlight__active" transition={spring.snappy} />}
                  {item.kind === 'type' ? (
                    <>
                      <span className="spotlight__thumb spotlight__thumb--pixel">
                        <PixelIcon name={item.type.id} size={20} />
                      </span>
                      <span className="spotlight__text">
                        <span className="spotlight__title">{item.type.label}</span>
                        <span className="spotlight__sub">{item.type.blurb}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <ProjectIcon src={item.hit.icon_url} title={item.hit.title} size={36} />
                      <span className="spotlight__text">
                        <span className="spotlight__title">{item.hit.title}</span>
                        <span className="spotlight__sub">{item.hit.description}</span>
                      </span>
                      <span className="spotlight__meta">
                        <span className="chip">{typeOfHit(item.hit).label}</span>
                        <span className="spotlight__dl">
                          <Icon name="download" size={14} />
                          {formatCompact(item.hit.downloads)}
                        </span>
                      </span>
                    </>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
            {searching && items.length > 0 && (
              <li
                id={`${listId}-${items.length}`}
                role="option"
                aria-selected={active === items.length}
                className="spotlight__item spotlight__item--all"
                onPointerMove={() => setActive(items.length)}
                onClick={() => go(items.length)}
              >
                {active === items.length && (
                  <motion.span layoutId="spotlight-active" className="spotlight__active" transition={spring.snappy} />
                )}
                <span className="spotlight__thumb">
                  <Icon name="search" size={18} />
                </span>
                <span className="spotlight__title">Ver todos os resultados para “{debounced}”</span>
                <span className="kbd">↵</span>
              </li>
            )}
          </ul>
        </div>

        <footer className="spotlight__foot">
          <span>
            <span className="kbd">↑</span> <span className="kbd">↓</span> navegar
          </span>
          <span>
            <span className="kbd">↵</span> abrir
          </span>
        </footer>
      </motion.div>
    </div>
  )
}
