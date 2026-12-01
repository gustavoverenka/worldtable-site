import { motion, useReducedMotion } from 'motion/react'

/**
 * Ícones de pixel desenhados para o Worldtable (grade 10x10).
 *   #  cor principal (currentColor)
 *   +  acento (diamante)
 */
const ART = {
  mod: [
    '....##....',
    '.#.####.#.',
    '..##++##..',
    '.##+..+##.',
    '###+..+###',
    '###+..+###',
    '.##+..+##.',
    '..##++##..',
    '.#.####.#.',
    '....##....',
  ],
  modpack: [
    '.########.',
    '#++++++++#',
    '#++++++++#',
    '##########',
    '#........#',
    '#...##...#',
    '#...##...#',
    '#........#',
    '#........#',
    '.########.',
  ],
  resourcepack: [
    '........##',
    '.......###',
    '......###.',
    '.....###..',
    '....###...',
    '...+##....',
    '..+++.....',
    '.++++.....',
    '+++.......',
    '++........',
  ],
  datapack: [
    '..##..##..',
    '.#......#.',
    '.#......#.',
    '.#..++..#.',
    '#...++...#',
    '.#..++..#.',
    '.#......#.',
    '.#......#.',
    '..##..##..',
    '..........',
  ],
  plugin: [
    '..#....#..',
    '..#....#..',
    '.########.',
    '.#++++++#.',
    '.#++++++#.',
    '.#++++++#.',
    '..######..',
    '....##....',
    '....##....',
    '....##....',
  ],
  logo: [
    '#.......#',
    '#.......#',
    '#...#...#',
    '#..#.#..#',
    '#.#...#.#',
    '.+.....+.',
  ],
}

function cells(name) {
  const rows = ART[name] || ART.mod
  const out = []
  rows.forEach((row, y) => {
    ;[...row].forEach((ch, x) => {
      if (ch !== '.') out.push({ x, y, accent: ch === '+' })
    })
  })
  return { out, w: rows[0].length, h: rows.length }
}

/**
 * @param {string}  name      mod | modpack | resourcepack | datapack | plugin | logo
 * @param {boolean} assemble  monta o ícone bloco a bloco ao aparecer
 */
export function PixelIcon({ name, size = 24, assemble = false, className, style }) {
  const reduce = useReducedMotion()
  const { out, w, h } = cells(name)
  const animated = assemble && !reduce

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={size}
      height={(size * h) / w}
      className={className}
      style={style}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {out.map(({ x, y, accent }) =>
        animated ? (
          <motion.rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={1}
            height={1}
            fill={accent ? 'var(--diamond)' : 'currentColor'}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ transformOrigin: `${x + 0.5}px ${y + 0.5}px`, transformBox: 'view-box' }}
            transition={{
              type: 'spring',
              visualDuration: 0.3,
              bounce: 0.4,
              // monta de baixo para cima, como blocos sendo colocados
              delay: (h - y) * 0.022 + x * 0.008,
            }}
          />
        ) : (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={accent ? 'var(--diamond)' : 'currentColor'} />
        ),
      )}
    </svg>
  )
}
