const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('pt-BR')
const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatCompact = (n) => compact.format(n ?? 0)
export const formatNumber = (n) => full.format(n ?? 0)
export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : '')

const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
]

export function timeAgo(iso) {
  if (!iso) return ''
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
  }
  return 'agora mesmo'
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let i = -1
  let v = bytes
  do {
    v /= 1024
    i++
  } while (v >= 1024 && i < units.length - 1)
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${units[i]}`
}

const isRelease = (v) => /^\d+\.\d+(\.\d+)?$/.test(v)

/** ["1.20", "1.20.1", ..., "1.21.4"] -> "1.20 até 1.21.4" */
export function versionRange(list = []) {
  const releases = list.filter(isRelease)
  if (!releases.length) return list[list.length - 1] || ''
  if (releases.length === 1) return releases[0]
  return `${releases[0]} até ${releases[releases.length - 1]}`
}

export function pluralize(n, one, many) {
  return `${formatCompact(n)} ${n === 1 ? one : many}`
}
