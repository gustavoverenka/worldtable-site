import { Link, useLocation } from 'react-router'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { contentTags } from '../lib/categories'
import { formatCompact, timeAgo } from '../lib/format'
import { spotlight } from '../lib/spotlight'
import { gridItem, spring } from '../motion/tokens'
import { Icon } from './Icon'
import { ProjectIcon } from './ProjectIcon'
import './ProjectCard.css'

/** Estado de navegação que abre o projeto como folha por cima da página atual. */
export function useOpenState() {
  const location = useLocation()
  const background = location.state?.backgroundLocation || location
  return (hit, layoutKey) => ({ backgroundLocation: background, hit, layoutKey })
}

/** Inclinação 3D que segue o cursor. Retorna estilo + handlers. */
export function useTilt(max = 7) {
  const reduce = useReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const rotateX = useSpring(rx, spring.follow)
  const rotateY = useSpring(ry, spring.follow)

  function onPointerMove(e) {
    spotlight(e)
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    ry.set(px * max)
    rx.set(-py * max)
  }
  function onPointerLeave() {
    rx.set(0)
    ry.set(0)
  }
  return { style: { rotateX, rotateY, transformPerspective: 900 }, onPointerMove, onPointerLeave }
}

export function ProjectCard({ hit, index = 0, scope = 'grid' }) {
  const openState = useOpenState()
  const tilt = useTilt()
  const key = `${scope}-${hit.project_id}`
  const tags = contentTags(hit.display_categories || hit.categories)

  return (
    <motion.article
      layoutId={`card-${key}`}
      className="card glass glass--1 lit"
      data-cursor="card"
      custom={index}
      variants={gridItem}
      initial="hidden"
      animate="show"
      exit="exit"
      whileHover={{ y: -4 }}
      transition={spring.morph}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      style={{ ...tilt.style, borderRadius: 20 }}
    >
      <div className="card__head">
        <ProjectIcon layoutId={`icon-${key}`} src={hit.icon_url} title={hit.title} size={56} />
        <div className="card__titles">
          <motion.h3 layoutId={`title-${key}`} className="card__title" transition={spring.morph}>
            <Link to={`/projeto/${hit.slug}`} state={openState(hit, key)} className="card__link">
              {hit.title}
            </Link>
          </motion.h3>
          <p className="card__author">por {hit.author}</p>
        </div>
      </div>

      <p className="card__desc">{hit.description}</p>

      {tags.length > 0 && (
        <ul className="card__tags" aria-label="Categorias">
          {tags.map((t) => (
            <li key={t.id} className="chip">
              {t.label}
            </li>
          ))}
        </ul>
      )}

      <footer className="card__stats">
        <span title="Downloads">
          <Icon name="download" size={14} />
          <span className="num">{formatCompact(hit.downloads)}</span>
          <span className="sr-only">downloads</span>
        </span>
        <span title="Seguidores">
          <Icon name="heart" size={14} />
          <span className="num">{formatCompact(hit.follows)}</span>
          <span className="sr-only">seguidores</span>
        </span>
        <span className="card__updated" title="Última atualização">
          <Icon name="clock" size={14} />
          {timeAgo(hit.date_modified)}
        </span>
      </footer>
    </motion.article>
  )
}

/** Card grande da prateleira: usa o screenshot em destaque do projeto. */
export function FeatureCard({ hit, index = 0, scope = 'shelf' }) {
  const openState = useOpenState()
  const tilt = useTilt(5)
  const key = `${scope}-${hit.project_id}`
  const image = hit.featured_gallery || hit.gallery?.[0]

  return (
    <motion.article
      layoutId={`card-${key}`}
      className="feature glass glass--1 lit"
      data-cursor="card"
      custom={index}
      variants={gridItem}
      initial="hidden"
      animate="show"
      exit="exit"
      whileHover="hover"
      transition={spring.morph}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      style={{ ...tilt.style, borderRadius: 24 }}
    >
      <div className="feature__media">
        {image ? (
          <motion.img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            variants={{ hover: { scale: 1.06 } }}
            transition={spring.smooth}
          />
        ) : (
          <div className="feature__placeholder" style={{ '--tint': hit.color ? `#${hit.color.toString(16).padStart(6, '0')}` : 'var(--lapis)' }} />
        )}
      </div>

      <div className="feature__body">
        <ProjectIcon layoutId={`icon-${key}`} src={hit.icon_url} title={hit.title} size={52} />
        <motion.h3 layoutId={`title-${key}`} className="feature__title" transition={spring.morph}>
          <Link to={`/projeto/${hit.slug}`} state={openState(hit, key)} className="card__link">
            {hit.title}
          </Link>
        </motion.h3>
        <p className="feature__desc">{hit.description}</p>
        <footer className="card__stats">
          <span>
            <Icon name="download" size={14} />
            <span className="num">{formatCompact(hit.downloads)}</span>
            <span className="sr-only">downloads</span>
          </span>
          <span>
            <Icon name="heart" size={14} />
            <span className="num">{formatCompact(hit.follows)}</span>
            <span className="sr-only">seguidores</span>
          </span>
        </footer>
      </div>
    </motion.article>
  )
}
