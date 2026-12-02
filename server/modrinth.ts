import type { FastifyInstance } from 'fastify'
import { fromNodeHeaders } from 'better-auth/node'
import { z } from 'zod'
import type { Auth } from './auth.js'

const slugPattern = /^[a-z0-9!@$()+,._-]{1,128}$/i
const versionId = z.string().regex(/^[a-z0-9]{1,64}$/i)
const fileHash = z.string().regex(/^[a-f0-9]{128}$/i)
const downloadBody = z.object({ versionId, fileHash }).strict()

const publicFile = z.object({
  filename: z.string(),
  hashes: z.object({ sha512: fileHash }),
  primary: z.boolean(),
  size: z.number(),
})
const publicVersion = z.object({
  id: versionId,
  name: z.string().nullable(),
  version_number: z.string(),
  version_type: z.string(),
  game_versions: z.array(z.string()),
  loaders: z.array(z.string()),
  date_published: z.string(),
  downloads: z.number(),
  dependencies: z.array(z.object({
    project_id: z.string().nullish(),
    dependency_type: z.string(),
  })),
  files: z.array(publicFile),
})
const versionList = z.array(publicVersion)
const downloadFiles = z.object({
  files: z.array(z.object({ url: z.string(), hashes: publicFile.shape.hashes })),
})

function modrinth(path: string) {
  return fetch(`https://api.modrinth.com/v2/${path}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'gustavoverenka/worldtable-site (worldtable-site.vercel.app)' },
    redirect: 'error',
    signal: AbortSignal.timeout(6500),
  })
}

function cdnUrl(value: string) {
  const url = URL.parse(value)
  if (url?.origin === 'https://cdn.modrinth.com' && !url.username && !url.password &&
      /^\/data\/[a-z0-9]+\/versions\/[a-z0-9]+\/[^/]+$/i.test(url.pathname)) return url.href
  return null
}

export function registerModrinthDownloads(app: FastifyInstance, auth: Auth, origins: readonly string[]) {
  app.get<{ Params: { slug: string } }>('/api/catalog/:slug/versions', {
    config: { rateLimit: { max: 120, timeWindow: '1 minute' } },
  }, async (req, reply) => {
    const { slug } = req.params
    reply.header('Cache-Control', 'no-store')
    if (!slugPattern.test(slug)) return reply.code(400).send({ code: 'INVALID_INPUT' })

    try {
      const response = await modrinth(`project/${encodeURIComponent(slug)}/version`)
      if (response.status === 404) return reply.code(404).send({ code: 'NOT_FOUND' })
      if (!response.ok) throw new Error('Modrinth indisponível')
      // A resposta pública contém apenas os metadados usados na interface.
      const versions = versionList.parse(await response.json())
      return reply.header('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=60')
        .send(versions)
    } catch {
      return reply.code(502).send({ code: 'CATALOG_UNAVAILABLE' })
    }
  })

  app.post('/api/downloads', {
    config: { rateLimit: { max: 35, timeWindow: '1 minute' } },
  }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    if (!origins.includes(req.headers.origin || ''))
      return reply.code(403).send({ code: 'ORIGIN_NOT_ALLOWED' })

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
      query: { disableRefresh: true },
    })
    if (!session?.user.emailVerified)
      return reply.code(401).send({ code: 'LOGIN_REQUIRED' })

    const parsed = downloadBody.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ code: 'INVALID_INPUT' })

    try {
      const response = await modrinth(`version/${parsed.data.versionId}`)
      if (response.status === 404) return reply.code(404).send({ code: 'FILE_NOT_FOUND' })
      if (!response.ok) throw new Error('Modrinth indisponível')

      const version = downloadFiles.parse(await response.json())
      const file = version.files.find((item) => item.hashes.sha512 === parsed.data.fileHash)
      if (!file) return reply.code(404).send({ code: 'FILE_NOT_FOUND' })

      const url = cdnUrl(file.url)
      if (!url) return reply.code(502).send({ code: 'DOWNLOAD_UNAVAILABLE' })
      return { url }
    } catch {
      return reply.code(502).send({ code: 'DOWNLOAD_UNAVAILABLE' })
    }
  })
}