import { useRef } from 'react'
import { motion } from 'motion/react'
import { spring } from '../motion/tokens'

/**
 * Controle segmentado (escolha única) com pílula azul que desliza.
 * Com `tabs`, vira uma lista de abas (role="tablist"); o painel deve ter id `${id}-panel`.
 * Teclado: setas esquerda/direita, Home/End.
 *
 * @param {string} id  identifica a pílula (layoutId) — use um id por controle
 */
export function Segmented({ id, label, value, onChange, options, className = '', variants, tabs = false }) {
  const refs = useRef([])
  const index = options.findIndex((o) => o.value === value)

  function onKeyDown(e) {
    let next = null
    if (e.key === 'ArrowRight') next = (index + 1) % options.length
    if (e.key === 'ArrowLeft') next = (index - 1 + options.length) % options.length
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = options.length - 1
    if (next === null) return
    e.preventDefault()
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <motion.div
      className={`segmented glass glass--1 ${className}`}
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      onKeyDown={onKeyDown}
      variants={variants}
    >
      {options.map((o, i) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role={tabs ? 'tab' : 'radio'}
            {...(tabs
              ? { 'aria-selected': selected, id: `${id}-tab-${o.value}`, 'aria-controls': `${id}-panel` }
              : { 'aria-checked': selected })}
            tabIndex={selected ? 0 : -1}
            className="segmented__item"
            data-selected={selected}
            onClick={() => onChange(o.value)}
          >
            {selected && <motion.span layoutId={`seg-${id}`} className="segmented__pill" transition={spring.lively} />}
            {o.label}
          </button>
        )
      })}
    </motion.div>
  )
}
