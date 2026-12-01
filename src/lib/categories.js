/**
 * Categorias do Worldtable e como cada uma vira um filtro (facet) na busca
 * do Modrinth.
 *
 * Facets: a lista externa é "E", cada lista interna é "OU".
 *   [["a","b"],["c"]]  =>  (a OU b) E c
 *
 * Plugins e data packs são identificados pelos loaders nas categorias, que é
 * como o próprio site do Modrinth filtra esses tipos.
 */

const MOD_LOADERS = ['fabric', 'forge', 'neoforge', 'quilt']
const PLUGIN_LOADERS = ['paper', 'spigot', 'bukkit', 'purpur', 'folia', 'velocity', 'bungeecord', 'waterfall', 'sponge']

const anyOf = (prefix, list) => list.map((v) => `${prefix}:${v}`)

export const TYPES = {
  mod: {
    id: 'mod',
    label: 'Mods',
    singular: 'mod',
    blurb: 'Blocos, criaturas, mecânicas e sistemas novos para o jogo.',
    facets: [['project_type:mod'], anyOf('categories', [...MOD_LOADERS, 'liteloader', 'modloader', 'rift'])],
    loaders: MOD_LOADERS,
  },
  modpack: {
    id: 'modpack',
    label: 'Modpacks',
    singular: 'modpack',
    blurb: 'Coleções de mods já configuradas para instalar de uma vez.',
    facets: [['project_type:modpack']],
    loaders: MOD_LOADERS,
  },
  resourcepack: {
    id: 'resourcepack',
    label: 'Resource packs',
    singular: 'resource pack',
    blurb: 'Texturas, sons, fontes e interface com outra cara.',
    facets: [['project_type:resourcepack']],
    loaders: [],
  },
  datapack: {
    id: 'datapack',
    label: 'Data packs',
    singular: 'data pack',
    blurb: 'Receitas, estruturas e regras novas sem instalar mods.',
    facets: [['categories:datapack']],
    loaders: [],
  },
  plugin: {
    id: 'plugin',
    label: 'Plugins',
    singular: 'plugin',
    blurb: 'Complementos para servidores Bukkit, Spigot, Paper e proxies.',
    facets: [anyOf('categories', PLUGIN_LOADERS)],
    loaders: ['paper', 'spigot', 'bukkit', 'purpur', 'folia', 'velocity'],
  },
}

export const TYPE_LIST = Object.values(TYPES)

export const LOADER_LABELS = {
  fabric: 'Fabric',
  forge: 'Forge',
  neoforge: 'NeoForge',
  quilt: 'Quilt',
  paper: 'Paper',
  spigot: 'Spigot',
  bukkit: 'Bukkit',
  purpur: 'Purpur',
  folia: 'Folia',
  velocity: 'Velocity',
  bungeecord: 'BungeeCord',
  waterfall: 'Waterfall',
  sponge: 'Sponge',
  datapack: 'Data pack',
  minecraft: 'Vanilla',
  iris: 'Iris',
  optifine: 'OptiFine',
  liteloader: 'LiteLoader',
  modloader: 'ModLoader',
  rift: 'Rift',
}

export const SORTS = [
  { id: 'relevance', label: 'Relevância' },
  { id: 'downloads', label: 'Mais baixados' },
  { id: 'follows', label: 'Mais seguidos' },
  { id: 'newest', label: 'Mais novos' },
  { id: 'updated', label: 'Atualizados' },
]

/** Descobre a categoria do Worldtable a partir de um resultado da API. */
export function typeOfHit(hit) {
  const cats = hit.categories || hit.loaders || []
  if (hit.project_type === 'modpack') return TYPES.modpack
  if (hit.project_type === 'resourcepack') return TYPES.resourcepack
  if (cats.includes('datapack') || hit.project_type === 'datapack') return TYPES.datapack
  if (hit.project_type === 'plugin' || cats.some((c) => PLUGIN_LOADERS.includes(c))) {
    if (!cats.some((c) => MOD_LOADERS.includes(c))) return TYPES.plugin
  }
  return TYPES[hit.project_type] || TYPES.mod
}

export const labelLoader = (id) => LOADER_LABELS[id] || id.charAt(0).toUpperCase() + id.slice(1)

const CATEGORY_LABELS = {
  adventure: 'Aventura',
  cursed: 'Amaldiçoado',
  decoration: 'Decoração',
  economy: 'Economia',
  equipment: 'Equipamento',
  food: 'Comida',
  'game-mechanics': 'Mecânicas',
  library: 'Biblioteca',
  magic: 'Magia',
  management: 'Gestão',
  minigame: 'Minigame',
  mobs: 'Criaturas',
  optimization: 'Otimização',
  social: 'Social',
  storage: 'Armazenamento',
  technology: 'Tecnologia',
  transportation: 'Transporte',
  utility: 'Utilidade',
  worldgen: 'Geração de mundo',
  combat: 'Combate',
  challenging: 'Desafiador',
  'kitchen-sink': 'Variado',
  lightweight: 'Leve',
  multiplayer: 'Multiplayer',
  quests: 'Missões',
  realistic: 'Realista',
  'semi-realistic': 'Semirrealista',
  simplistic: 'Simples',
  themed: 'Temático',
  tweaks: 'Ajustes',
  'vanilla-like': 'Estilo vanilla',
  audio: 'Áudio',
  blocks: 'Blocos',
  'core-shaders': 'Core shaders',
  entities: 'Entidades',
  environment: 'Ambiente',
  fonts: 'Fontes',
  gui: 'Interface',
  items: 'Itens',
  locale: 'Idioma',
  models: 'Modelos',
  fantasy: 'Fantasia',
  cartoon: 'Cartoon',
  atmosphere: 'Atmosfera',
}

/** Categorias de conteúdo (sem loaders), traduzidas, para exibir em chips. */
export function contentTags(list = [], max = 3) {
  return list
    .filter((c) => !LOADER_LABELS[c])
    .slice(0, max)
    .map((c) => ({ id: c, label: CATEGORY_LABELS[c] || c.replace(/-/g, ' ') }))
}

/** Loaders presentes numa lista de categorias. */
export function loadersIn(list = []) {
  return list.filter((c) => LOADER_LABELS[c] && c !== 'datapack' && c !== 'minecraft')
}
