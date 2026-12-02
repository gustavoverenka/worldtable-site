import { TYPES } from './categories'

/**
 * Cliente da API pública do Modrinth (v2).
 * Docs: https://docs.modrinth.com/api/
 *
 * Observação: o Modrinth pede um User-Agent identificando o app, mas
 * navegadores não deixam o JavaScript alterar esse cabeçalho. Para apps que
 * rodam no navegador isso é esperado; o importante é respeitar o limite de
 * requisições (300/min por IP). O React Query cuida do cache.
 */

const BASE = 'https://api.modrinth.com/v2'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function get(path, params, signal) {
  const url = new URL(path.startsWith('/api/') ? path : BASE + path, window.location.origin)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue
      url.searchParams.set(key, typeof value === 'string' ? value : JSON.stringify(value))
    }
  }

  let res
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(0, 'Sem conexão com o Modrinth.')
  }

  if (!res.ok) {
    if (res.status === 429) throw new ApiError(429, 'Muitas buscas em pouco tempo.')
    if (res.status === 404) throw new ApiError(404, 'Projeto não encontrado.')
    throw new ApiError(res.status, `O Modrinth respondeu com erro ${res.status}.`)
  }
  return res.json()
}

/**
 * Busca projetos.
 * @param {object} o
 * @param {string} [o.query]
 * @param {string} [o.type]    id de TYPES (mod, modpack...). Vazio = todos.
 * @param {string} [o.version] versão do jogo, ex. "1.21.1"
 * @param {string} [o.loader]  ex. "fabric"
 * @param {string} [o.sort]    relevance | downloads | follows | newest | updated
 */
export function searchProjects({ query, type, version, loader, sort = 'relevance', offset = 0, limit = 24 }, signal) {
  const facets = []
  if (type && TYPES[type]) facets.push(...TYPES[type].facets)
  if (version) facets.push([`versions:${version}`])
  if (loader) facets.push([`categories:${loader}`])

  return get(
    '/search',
    {
      query: query?.trim() || undefined,
      facets: facets.length ? facets : undefined,
      index: sort,
      offset,
      limit,
    },
    signal,
  )
}

export const getProject = (slug, signal) => get(`/project/${encodeURIComponent(slug)}`, null, signal)

export const getVersions = (slug, signal) => get(`/api/catalog/${encodeURIComponent(slug)}/versions`, null, signal)

export const getMembers = (slug, signal) => get(`/project/${encodeURIComponent(slug)}/members`, null, signal)

export const getProjects = (ids, signal) => (ids.length ? get('/projects', { ids }, signal) : Promise.resolve([]))

export const getGameVersions = (signal) => get('/tag/game_version', null, signal)

export const modrinthUrl = (project) =>
  `https://modrinth.com/${project.project_type || 'mod'}/${project.slug || project.id || project.project_id}`
