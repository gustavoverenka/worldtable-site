import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { getGameVersions, getMembers, getProject, getProjects, getVersions, searchProjects } from './modrinth'

const PAGE = 24

export function useSearch(params, { limit = PAGE, enabled = true } = {}) {
  return useQuery({
    queryKey: ['search', params, limit],
    queryFn: ({ signal }) => searchProjects({ ...params, limit }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useInfiniteSearch(params) {
  return useInfiniteQuery({
    queryKey: ['search-infinite', params],
    queryFn: ({ pageParam, signal }) => searchProjects({ ...params, offset: pageParam, limit: PAGE }, signal),
    initialPageParam: 0,
    getNextPageParam: (last) => {
      const next = last.offset + last.limit
      return next < last.total_hits ? next : undefined
    },
    placeholderData: keepPreviousData,
  })
}

/** Total de projetos por categoria (para a mesa de trabalho da home). */
export function useTypeCount(type) {
  return useQuery({
    queryKey: ['count', type],
    queryFn: ({ signal }) => searchProjects({ type, limit: 1 }, signal).then((r) => r.total_hits),
    staleTime: 1000 * 60 * 30,
  })
}

export function useProject(slug, placeholder) {
  return useQuery({
    queryKey: ['project', slug],
    queryFn: ({ signal }) => getProject(slug, signal),
    placeholderData: placeholder,
    enabled: !!slug,
  })
}

export function useVersions(slug) {
  return useQuery({
    queryKey: ['versions', slug],
    queryFn: ({ signal }) => getVersions(slug, signal),
    enabled: !!slug,
  })
}

export function useMembers(slug) {
  return useQuery({
    queryKey: ['members', slug],
    queryFn: ({ signal }) => getMembers(slug, signal),
    enabled: !!slug,
  })
}

export function useProjectsByIds(ids) {
  return useQuery({
    queryKey: ['projects', ids],
    queryFn: ({ signal }) => getProjects(ids, signal),
    enabled: ids.length > 0,
  })
}

export function useGameVersions() {
  return useQuery({
    queryKey: ['game-versions'],
    queryFn: ({ signal }) => getGameVersions(signal),
    staleTime: Infinity,
    select: (list) => list.filter((v) => v.version_type === 'release').map((v) => v.version),
  })
}
