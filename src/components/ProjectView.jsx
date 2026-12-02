import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { contentTags, labelLoader, loadersIn, typeOfHit } from '../lib/categories'
import { useMembers, useProjectsByIds, useVersions } from '../lib/queries'
import { modrinthUrl } from '../lib/modrinth'
import { formatBytes, formatCompact, formatDate, formatNumber, timeAgo, versionRange } from '../lib/format'
import { spring } from '../motion/tokens'
import { DownloadButton } from './DownloadButton'
import { Gallery } from './Gallery'
import { Icon } from './Icon'
import { Markdown } from './Markdown'
import { ProjectIcon } from './ProjectIcon'
import { Segmented } from './Segmented'
import { Select } from './Select'
import './ProjectView.css'

/** Converte um resultado de busca no formato de projeto, para mostrar algo na hora. */
export function projectFromHit(hit) {
  if (!hit) return undefined
  return {
    id: hit.project_id,
    slug: hit.slug,
    title: hit.title,
    description: hit.description,
    icon_url: hit.icon_url,
    downloads: hit.downloads,
    followers: hit.follows,
    updated: hit.date_modified,
    published: hit.date_created,
    categories: hit.categories || [],
    loaders: loadersIn(hit.categories),
    game_versions: hit.versions || [],
    project_type: hit.project_type,
    license: hit.license ? { id: hit.license, name: hit.license } : null,
    gallery: (hit.gallery || []).map((url, i) => ({ url, featured: url === hit.featured_gallery, ordering: i })),
    client_side: hit.client_side,
    server_side: hit.server_side,
    body: null,
    author: hit.author,
  }
}

const SIDE = { required: 'Obrigatório', optional: 'Opcional', unsupported: 'Não usa', unknown: 'Não informado' }
const CHANNEL = { release: 'Estável', beta: 'Beta', alpha: 'Alfa' }

const content = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { ...spring.smooth, delay: 0.16 } },
  exit: { opacity: 0, transition: { duration: 0.1 } },
}

/**
 * Conteúdo de um projeto. Usado na folha (por cima da página) e na página direta.
 * @param {string} layoutKey  liga o ícone e o título aos do card de origem
 * @param {object} linkState  estado para links internos (mantém a folha aberta)
 */
export function ProjectView({ project, loading, layoutKey, linkState, titleId }) {
  const { search } = useLocation()
  const [tab, setTab] = useState(() => new URLSearchParams(search).get('aba') === 'versoes' ? 'versions' : 'about')
  const [dir, setDir] = useState(0)
  const versions = useVersions(project.slug)
  const latest = versions.data?.[0]
  const type = typeOfHit({ ...project, categories: [...(project.categories || []), ...(project.loaders || [])] })
  const tags = contentTags(project.categories, 6)

  const tabs = [
    { value: 'about', label: 'Descrição' },
    { value: 'gallery', label: `Galeria${project.gallery?.length ? ` (${project.gallery.length})` : ''}` },
    { value: 'versions', label: `Versões${versions.data ? ` (${versions.data.length})` : ''}` },
  ]

  function changeTab(next) {
    const a = tabs.findIndex((t) => t.value === tab)
    const b = tabs.findIndex((t) => t.value === next)
    setDir(b > a ? 1 : -1)
    setTab(next)
  }

  return (
    <article className="pv">
      <header className="pv__head">
        <ProjectIcon layoutId={layoutKey ? `icon-${layoutKey}` : undefined} src={project.icon_url} title={project.title} size={104} radius={26} />
        <div className="pv__heading">
          <motion.h1 id={titleId} layoutId={layoutKey ? `title-${layoutKey}` : undefined} className="pv__title" transition={spring.morph}>
            {project.title}
          </motion.h1>
          <motion.div variants={content} initial="hidden" animate="show" exit="exit">
            <p className="pv__by">
              <span className="chip">{type.singular.charAt(0).toUpperCase() + type.singular.slice(1)}</span>
              {project.author && <span>por {project.author}</span>}
            </p>
            <p className="pv__desc">{project.description}</p>
          </motion.div>
        </div>
      </header>

      <motion.div variants={content} initial="hidden" animate="show" exit="exit">
        <div className="pv__actions">
          {latest ? (
            <DownloadButton version={latest} label={`Baixar ${latest.version_number}`} />
          ) : versions.isError ? (
            <button type="button" className="btn btn--glass" onClick={() => versions.refetch()} disabled={versions.isFetching}>
              Recarregar versões
            </button>
          ) : (
            <span className="btn btn--primary pv__btn-wait" aria-busy={versions.isPending}>
              {versions.isPending ? 'Buscando versões…' : 'Sem arquivos'}
            </span>
          )}
          <a className="btn btn--glass" href={modrinthUrl(project)} target="_blank" rel="noopener noreferrer" data-cursor="snap">
            Abrir no Modrinth
            <Icon name="external" size={16} />
          </a>
        </div>

        <dl className="pv__stats">
          <Stat label="Downloads" value={formatCompact(project.downloads)} title={formatNumber(project.downloads)} />
          <Stat label="Seguidores" value={formatCompact(project.followers)} title={formatNumber(project.followers)} />
          <Stat label="Atualizado" value={timeAgo(project.updated)} title={formatDate(project.updated)} small />
          <Stat label="Licença" value={project.license?.id?.replace(/^LicenseRef-/, '') || '—'} title={project.license?.name} small />
        </dl>

        <div className="pv__layout">
          <div className="pv__main">
            <Segmented id="pv-tabs" label="Seções do projeto" tabs value={tab} onChange={changeTab} options={tabs} />

            <div id="pv-tabs-panel" role="tabpanel" aria-labelledby={`pv-tabs-tab-${tab}`} className="pv__panel">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={tab}
                  custom={dir}
                  variants={{
                    enter: (d) => ({ opacity: 0, x: d * 28 }),
                    center: { opacity: 1, x: 0 },
                    leave: (d) => ({ opacity: 0, x: d * -28 }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="leave"
                  transition={spring.smooth}
                >
                  {tab === 'about' &&
                    (project.body == null ? <BodySkeleton /> : <Markdown>{project.body}</Markdown>)}
                  {tab === 'gallery' && <Gallery images={project.gallery} />}
                  {tab === 'versions' && <Versions query={versions} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <aside className="pv__side" aria-label="Detalhes">
            <SideBlock title="Compatibilidade">
              <p className="pv__range">
                <span className="num">{versionRange(project.game_versions) || '—'}</span>
              </p>
              {project.loaders?.length > 0 && (
                <ul className="pv__chips">
                  {project.loaders.map((l) => (
                    <li key={l} className="chip">
                      {labelLoader(l)}
                    </li>
                  ))}
                </ul>
              )}
              {(project.client_side || project.server_side) && (
                <ul className="pv__sides">
                  <li>
                    <Icon name="monitor" size={16} /> Cliente <span>{SIDE[project.client_side] || SIDE.unknown}</span>
                  </li>
                  <li>
                    <Icon name="server" size={16} /> Servidor <span>{SIDE[project.server_side] || SIDE.unknown}</span>
                  </li>
                </ul>
              )}
            </SideBlock>

            {tags.length > 0 && (
              <SideBlock title="Categorias">
                <ul className="pv__chips">
                  {tags.map((t) => (
                    <li key={t.id} className="chip">
                      {t.label}
                    </li>
                  ))}
                </ul>
              </SideBlock>
            )}

            <Dependencies version={latest} linkState={linkState} />
            <Team slug={project.slug} />
            <Links project={project} />
          </aside>
        </div>
      </motion.div>
      {loading && <span className="sr-only" role="status">Carregando detalhes do projeto</span>}
    </article>
  )
}

function Stat({ label, value, title, small }) {
  return (
    <div className="pv__stat" title={title}>
      <dt>{label}</dt>
      <dd className={small ? 'pv__stat-small' : 'num'}>{value}</dd>
    </div>
  )
}

function SideBlock({ title, children }) {
  return (
    <section className="pv__block">
      <h2 className="pv__block-title">{title}</h2>
      {children}
    </section>
  )
}

function BodySkeleton() {
  return (
    <div className="pv__skeleton" aria-hidden="true">
      {[92, 100, 84, 96, 60, 0, 88, 100, 72].map((w, i) =>
        w ? <div key={i} className="skeleton__bar" style={{ width: `${w}%` }} /> : <div key={i} style={{ height: 12 }} />,
      )}
    </div>
  )
}

function Versions({ query }) {
  const [limit, setLimit] = useState(12)
  const [game, setGame] = useState('')
  const all = query.data || []

  const gameOptions = useMemo(() => {
    const set = new Set()
    all.forEach((v) => v.game_versions.forEach((g) => /^\d+\.\d+(\.\d+)?$/.test(g) && set.add(g)))
    const list = [...set].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    return [{ value: '', label: 'Todas' }, ...list.map((g) => ({ value: g, label: g }))]
  }, [all])

  if (query.isLoading) return <BodySkeleton />
  if (query.isError) return <p className="muted">Não foi possível carregar as versões. Tente abrir o projeto de novo.</p>
  if (!all.length) return <p className="muted">Esse projeto ainda não publicou versões.</p>

  const list = game ? all.filter((v) => v.game_versions.includes(game)) : all

  return (
    <div className="versions">
      <div className="versions__bar">
        <Select label="Versão do jogo" value={game} options={gameOptions} onChange={(g) => (setGame(g), setLimit(12))} />
        <p className="muted">
          {list.length} {list.length === 1 ? 'versão' : 'versões'}
        </p>
      </div>
      <ol className="versions__list">
        <AnimatePresence initial={false} mode="popLayout">
          {list.slice(0, limit).map((v, i) => {
            const file = v.files.find((f) => f.primary) || v.files[0]
            return (
              <motion.li
                key={v.id}
                layout
                className="version"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { ...spring.smooth, delay: Math.min(i, 10) * 0.025 } }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
              >
                <span className="version__channel" data-channel={v.version_type}>
                  {CHANNEL[v.version_type] || v.version_type}
                </span>
                <div className="version__main">
                  <p className="version__name">{v.name || v.version_number}</p>
                  <p className="version__meta">
                    <span>{versionRange(v.game_versions)}</span>
                    <span>{v.loaders.map(labelLoader).join(', ')}</span>
                    <span>{formatDate(v.date_published)}</span>
                    {file && <span>{formatBytes(file.size)}</span>}
                  </p>
                </div>
                <span className="version__dl num" title="Downloads">
                  {formatCompact(v.downloads)}
                </span>
                <DownloadButton version={v} variant="glass" compact label="Baixar" />
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ol>
      {list.length > limit && (
        <button type="button" className="btn btn--glass versions__more" data-cursor="snap" onClick={() => setLimit((l) => l + 12)}>
          Mostrar mais versões
        </button>
      )}
    </div>
  )
}

function Dependencies({ version, linkState }) {
  const deps = (version?.dependencies || []).filter((d) => d.project_id && (d.dependency_type === 'required' || d.dependency_type === 'optional'))
  const ids = [...new Set(deps.map((d) => d.project_id))].slice(0, 8)
  const { data } = useProjectsByIds(ids)
  if (!ids.length || !data?.length) return null
  const kind = Object.fromEntries(deps.map((d) => [d.project_id, d.dependency_type]))

  return (
    <SideBlock title="Dependências">
      <ul className="pv__deps">
        {data.map((p) => (
          <li key={p.id}>
            <Link to={`/projeto/${p.slug}`} state={linkState} className="pv__dep">
              <ProjectIcon src={p.icon_url} title={p.title} size={32} />
              <span className="pv__dep-name">{p.title}</span>
              <span className="pv__dep-kind" data-kind={kind[p.id]}>
                {kind[p.id] === 'required' ? 'Obrigatória' : 'Opcional'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SideBlock>
  )
}

function Team({ slug }) {
  const { data } = useMembers(slug)
  if (!data?.length) return null
  return (
    <SideBlock title="Equipe">
      <ul className="pv__team">
        {data.slice(0, 6).map((m) => (
          <li key={m.user.id || m.user.username}>
            <ProjectIcon src={m.user.avatar_url} title={m.user.username} size={28} radius={8} />
            <span className="pv__member">{m.user.username}</span>
            <span className="pv__role">{m.role}</span>
          </li>
        ))}
      </ul>
    </SideBlock>
  )
}

function Links({ project }) {
  const links = [
    project.source_url && { href: project.source_url, label: 'Código-fonte', icon: 'code' },
    project.issues_url && { href: project.issues_url, label: 'Relatar um problema', icon: 'bug' },
    project.wiki_url && { href: project.wiki_url, label: 'Wiki', icon: 'book' },
    project.discord_url && { href: project.discord_url, label: 'Discord', icon: 'chat' },
  ].filter(Boolean)
  if (!links.length) return null
  return (
    <SideBlock title="Links">
      <ul className="pv__links">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} target="_blank" rel="noopener noreferrer">
              <Icon name={l.icon} size={16} />
              {l.label}
              <Icon name="external" size={14} className="pv__ext" />
            </a>
          </li>
        ))}
      </ul>
    </SideBlock>
  )
}
