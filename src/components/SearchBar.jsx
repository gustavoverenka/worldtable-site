import { useState } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { spotlight } from '../lib/spotlight'
import { spring } from '../motion/tokens'
import { useMagnetic } from '../hooks/useMagnetic'
import { Icon } from './Icon'
import './SearchBar.css'

export function SearchBar({ initial = '', placeholder = 'Buscar mods, texturas, plugins…', variants }) {
  const navigate = useNavigate()
  const [value, setValue] = useState(initial)
  const magnet = useMagnetic(0.18)

  function submit(e) {
    e.preventDefault()
    const q = value.trim()
    navigate(q ? `/busca?q=${encodeURIComponent(q)}` : '/busca')
  }

  return (
    <motion.form
      role="search"
      className="searchbar glass glass--2 lit"
      onSubmit={submit}
      onPointerMove={spotlight}
      variants={variants}
      style={{ borderRadius: 999 }}
    >
      <Icon name="search" size={20} className="searchbar__icon" />
      <label htmlFor="hero-search" className="sr-only">
        Buscar no Worldtable
      </label>
      <input
        id="hero-search"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
      />
      <motion.button {...magnet} type="submit" className="btn btn--primary" data-cursor="snap" whileTap={{ scale: 0.94 }} transition={spring.snappy}>
        Buscar
      </motion.button>
    </motion.form>
  )
}
