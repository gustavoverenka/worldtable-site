import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { TYPE_LIST } from '../lib/categories'
import { spring } from '../motion/tokens'
import { useMagnetic } from '../hooks/useMagnetic'
import { Logo } from './Logo'
import { Icon } from './Icon'
import { ThemeToggle } from './ThemeToggle'
import { spotlight } from '../lib/spotlight'
import './Nav.css'

export function Nav({ onOpenSearch }) {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [hovered, setHovered] = useState(null)
  const location = useLocation()
  const searchMagnet = useMagnetic(0.2)

  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 24))

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  return (
    <header className="nav-wrap">
      <motion.nav
        className={`nav glass ${scrolled ? 'glass--3' : 'glass--2'} lit`}
        aria-label="Principal"
        onPointerMove={spotlight}
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1, paddingBlock: scrolled ? 6 : 8 }}
        transition={spring.smooth}
        style={{ borderRadius: 999 }}
      >
        <Link to="/" className="nav__brand" aria-label="Worldtable, início">
          <Logo />
        </Link>

        <ul className="nav__links" onPointerLeave={() => setHovered(null)}>
          {TYPE_LIST.map((t) => {
            const active = location.pathname === `/explorar/${t.id}`
            return (
              <li key={t.id}>
                <NavLink
                  to={`/explorar/${t.id}`}
                  className="nav__link"
                  onPointerEnter={() => setHovered(t.id)}
                  onFocus={() => setHovered(t.id)}
                  onBlur={() => setHovered(null)}
                >
                  {hovered === t.id && (
                    <motion.span layoutId="nav-hover" className="nav__hover" transition={spring.snappy} />
                  )}
                  <span className="nav__label">{t.label}</span>
                  {active && <motion.span layoutId="nav-active" className="nav__active" transition={spring.lively} />}
                </NavLink>
              </li>
            )
          })}
        </ul>

        <div className="nav__actions">
          <motion.button
            {...searchMagnet}
            type="button"
            className="btn btn--glass nav__search"
            data-cursor="snap"
            onClick={onOpenSearch}
            whileTap={{ scale: 0.95 }}
            aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
          >
            <Icon name="search" />
            <span className="nav__search-label">Buscar</span>
            <span className="kbd nav__search-kbd">{isMac ? '⌘K' : 'Ctrl K'}</span>
          </motion.button>
          <NavLink to="/conta" className="btn btn--glass btn--icon nav__account" aria-label="Minha conta" data-cursor="snap">
            <Icon name="user" />
          </NavLink>
          <ThemeToggle />
        </div>
      </motion.nav>
    </header>
  )
}
