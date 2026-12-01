import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { TYPES } from '../lib/categories'
import { useTypeCount } from '../lib/queries'
import { formatCompact } from '../lib/format'
import { spotlight } from '../lib/spotlight'
import { spring } from '../motion/tokens'
import { PixelIcon } from './PixelIcon'
import './CraftingTable.css'

/**
 * A mesa de trabalho do hero.
 * As cinco categorias ficam numa grade 3x3 em forma de cruz.
 * Passe o mouse (ou foque com Tab) num item e o slot de resultado mostra a
 * categoria e quantos projetos ela tem. Clique para "fabricar" e explorar.
 */
const LAYOUT = [null, 'modpack', null, 'resourcepack', 'mod', 'datapack', null, 'plugin', null]

export function CraftingTable() {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [selected, setSelected] = useState(null)
  const [crafting, setCrafting] = useState(false)
  const type = selected ? TYPES[selected] : null

  function craft(id) {
    if (crafting) return
    setSelected(id)
    if (reduce) {
      navigate(`/explorar/${id}`)
      return
    }
    setCrafting(true)
    setTimeout(() => navigate(`/explorar/${id}`), 380)
  }

  return (
    <motion.section
      className="craft glass glass--2 lit grain"
      aria-labelledby="craft-title"
      onPointerMove={spotlight}
      onPointerLeave={() => !crafting && setSelected(null)}
      variants={{
        hidden: { opacity: 0, y: 30, rotateX: 12 },
        show: { opacity: 1, y: 0, rotateX: 0, transition: { ...spring.smooth, delay: 0.5 } },
        exit: { opacity: 0, transition: { duration: 0.15 } },
      }}
      style={{ borderRadius: 28, transformPerspective: 1200 }}
    >
      <h2 id="craft-title" className="sr-only">
        Categorias
      </h2>

      <div className="craft__grid" role="group" aria-label="Escolha uma categoria">
        {LAYOUT.map((id, i) =>
          id ? (
            <Slot
              key={id}
              id={id}
              index={i}
              active={selected === id}
              dimmed={crafting && selected !== id}
              onSelect={setSelected}
              onCraft={craft}
            />
          ) : (
            <span key={i} className="craft__slot craft__slot--empty" aria-hidden="true" />
          ),
        )}
      </div>

      <div className="craft__arrow" aria-hidden="true">
        <motion.svg
          viewBox="0 0 7 5"
          width="42"
          height="30"
          shapeRendering="crispEdges"
          animate={{ x: crafting ? 8 : type ? 3 : 0, color: type ? 'var(--lapis)' : 'var(--fg-4)' }}
          transition={spring.lively}
        >
          {[
            [4, 0], [4, 1], [5, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [4, 3], [5, 3], [4, 4],
          ].map(([x, y]) => (
            <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
          ))}
        </motion.svg>
      </div>

      <div className="craft__output">
        <motion.button
          type="button"
          className="craft__result"
          data-cursor="snap"
          disabled={!type}
          onClick={() => type && craft(type.id)}
          aria-label={type ? `Explorar ${type.label}` : 'Escolha uma categoria na grade'}
          animate={crafting ? { scale: [1, 1.12, 1], transition: { duration: 0.38, times: [0, 0.4, 1] } } : { scale: 1 }}
          style={{ borderRadius: 14 }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={selected || 'empty'}
              className="craft__result-icon"
              initial={{ opacity: 0, scale: 0.4, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.6, x: 24, transition: { duration: 0.14 } }}
              transition={spring.lively}
            >
              <PixelIcon name={selected || 'logo'} size={selected ? 52 : 46} assemble />
            </motion.span>
          </AnimatePresence>
          {crafting && <motion.span className="craft__flash" initial={{ opacity: 0.9, scale: 0.6 }} animate={{ opacity: 0, scale: 1.8 }} transition={{ duration: 0.5 }} />}
        </motion.button>

        <div className="craft__caption" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected || 'empty'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {type ? <TypeCaption type={type} /> : <p className="craft__hint">Escolha um item na grade para ver a categoria.</p>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  )
}

function TypeCaption({ type }) {
  const { data: total, isLoading } = useTypeCount(type.id)
  return (
    <>
      <p className="craft__name">{type.label}</p>
      <p className="craft__count">
        <span className="num">{isLoading ? '···' : total != null ? formatCompact(total) : '—'}</span> projetos
      </p>
      <p className="craft__blurb">{type.blurb}</p>
    </>
  )
}

function Slot({ id, index, active, dimmed, onSelect, onCraft }) {
  const type = TYPES[id]
  // pré-carrega a contagem para o resultado aparecer instantâneo
  useTypeCount(id)

  return (
    <motion.button
      type="button"
      className="craft__slot"
      data-active={active}
      data-cursor="snap"
      aria-label={type.label}
      onPointerEnter={() => onSelect(id)}
      onFocus={() => onSelect(id)}
      onClick={() => onCraft(id)}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: dimmed ? 0.35 : 1, scale: 1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ ...spring.lively, delay: dimmed ? 0 : 0.7 + index * 0.04 }}
      style={{ borderRadius: 10 }}
    >
      <motion.span
        className="craft__slot-icon"
        animate={active ? { y: -3, scale: 1.12 } : { y: 0, scale: 1 }}
        transition={spring.lively}
      >
        <PixelIcon name={id} size={30} />
      </motion.span>
    </motion.button>
  )
}
