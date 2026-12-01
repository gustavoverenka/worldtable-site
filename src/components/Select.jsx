import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { spring } from '../motion/tokens'
import { Icon } from './Icon'
import './Select.css'

/**
 * Lista suspensa de vidro (listbox acessível).
 * Teclado: Enter/Espaço/↓ abre; ↑ ↓ Home End navegam; Enter escolhe; Esc fecha;
 * digitar uma letra pula para a opção que começa com ela.
 */
export function Select({ label, value, options, onChange, icon, align = 'start' }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef(null)
  const button = useRef(null)
  const list = useRef(null)
  const current = options.find((o) => o.value === value) || options[0]

  useEffect(() => {
    if (!open) return
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false)
    window.addEventListener('pointerdown', onDown)
    requestAnimationFrame(() => list.current?.focus())
    return () => window.removeEventListener('pointerdown', onDown)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function choose(i) {
    onChange(options[i].value)
    setOpen(false)
    button.current?.focus()
  }

  function onListKey(e) {
    const last = options.length - 1
    if (e.key === 'ArrowDown') setActive((i) => Math.min(last, i + 1))
    else if (e.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1))
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(last)
    else if (e.key === 'Enter' || e.key === ' ') choose(active)
    else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false)
      if (e.key === 'Escape') button.current?.focus()
      return
    } else if (e.key.length === 1) {
      const k = e.key.toLowerCase()
      const i = options.findIndex((o, idx) => idx > active && o.label.toLowerCase().startsWith(k))
      const j = i === -1 ? options.findIndex((o) => o.label.toLowerCase().startsWith(k)) : i
      if (j !== -1) setActive(j)
      return
    } else return
    e.preventDefault()
  }

  return (
    <div className="select" ref={root}>
      <motion.button
        ref={button}
        type="button"
        className="select__button btn btn--glass"
        data-cursor="snap"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setOpen(true)
          }
        }}
        whileTap={{ scale: 0.97 }}
      >
        {icon && <Icon name={icon} size={16} />}
        <span className="select__label">{label}</span>
        <span className="select__value">{current.label}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring.snappy} style={{ display: 'grid' }}>
          <Icon name="chevronDown" size={16} />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={`${id}-${active}`}
            className={`select__list glass glass--3 select__list--${align}`}
            onKeyDown={onListKey}
            initial={{ opacity: 0, scale: 0.94, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.12 } }}
            transition={spring.snappy}
            style={{ borderRadius: 18, transformOrigin: align === 'end' ? 'top right' : 'top left' }}
          >
            {options.map((o, i) => {
              const selected = o.value === value
              return (
                <li
                  key={o.value}
                  id={`${id}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={selected}
                  className="select__option"
                  data-active={i === active}
                  onPointerMove={() => setActive(i)}
                  onClick={() => choose(i)}
                >
                  {i === active && <motion.span layoutId={`${id}-hl`} className="select__hl" transition={spring.snappy} />}
                  <span className="select__option-label">{o.label}</span>
                  {selected && <Icon name="check" size={16} className="select__check" />}
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
