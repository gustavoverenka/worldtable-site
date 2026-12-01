import { Link } from 'react-router'
import { motion } from 'motion/react'
import { typeOfHit } from '../lib/categories'
import { useSearch } from '../lib/queries'
import { timeAgo } from '../lib/format'
import { spotlight } from '../lib/spotlight'
import { gridItem, spring } from '../motion/tokens'
import { useOpenState } from './ProjectCard'
import { ProjectIcon } from './ProjectIcon'
import { PixelIcon } from './PixelIcon'
import { StateMessage } from './StateMessage'
import { Reveal } from './Page'
import './RecentList.css'

/** Lista compacta: o que acabou de receber atualização, de todas as categorias. */
export function RecentList() {
  const { data, isLoading, isError, error, refetch } = useSearch({ sort: 'updated' }, { limit: 8 })
  const openState = useOpenState()

  return (
    <section className="recent container" aria-labelledby="recent-title">
      <Reveal className="recent__head">
        <h2 id="recent-title" className="section-title">
          Atualizados agora
        </h2>
        <p className="section-sub">Projetos que acabaram de receber uma versão nova.</p>
      </Reveal>

      {isError ? (
        <StateMessage kind="error" error={error} onRetry={refetch} />
      ) : (
        <ol className="recent__list">
          {(isLoading ? Array.from({ length: 8 }, () => null) : data.hits).map((hit, i) =>
            hit ? (
              <RecentRow key={hit.project_id} hit={hit} index={i} state={openState(hit, `recent-${hit.project_id}`)} />
            ) : (
              <li key={i} className="recent__row skeleton glass glass--1" aria-hidden="true" style={{ minHeight: 76 }} />
            ),
          )}
        </ol>
      )}
    </section>
  )
}

function RecentRow({ hit, index, state }) {
  const key = `recent-${hit.project_id}`
  const type = typeOfHit(hit)

  return (
    <motion.li
      layoutId={`card-${key}`}
      className="recent__row glass glass--1 lit"
      data-cursor="card"
      onPointerMove={spotlight}
      custom={index}
      variants={gridItem}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-40px' }}
      whileHover={{ x: 6 }}
      transition={spring.morph}
      style={{ borderRadius: 18 }}
    >
      <ProjectIcon layoutId={`icon-${key}`} src={hit.icon_url} title={hit.title} size={44} />
      <div className="recent__text">
        <motion.h3 layoutId={`title-${key}`} className="recent__title" transition={spring.morph}>
          <Link to={`/projeto/${hit.slug}`} state={state} className="card__link">
            {hit.title}
          </Link>
        </motion.h3>
        <p className="recent__desc">{hit.description}</p>
      </div>
      <span className="recent__type">
        <PixelIcon name={type.id} size={14} />
        {type.label}
      </span>
      <span className="recent__time">{timeAgo(hit.date_modified)}</span>
    </motion.li>
  )
}
