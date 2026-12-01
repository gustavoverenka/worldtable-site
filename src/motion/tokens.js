/**
 * Tokens de movimento.
 *
 * Os springs usam `visualDuration` + `bounce`, que é o mesmo modelo mental do
 * SwiftUI (response + dampingFraction): você diz quanto tempo a animação
 * "parece" durar e quanto ela quica, em vez de ajustar rigidez e massa.
 */

export const spring = {
  /** Resposta imediata a toques: botões, chips, toggles. */
  snappy: { type: 'spring', visualDuration: 0.22, bounce: 0.18 },
  /** Padrão da interface: entradas, trocas de conteúdo. */
  smooth: { type: 'spring', visualDuration: 0.4, bounce: 0.12 },
  /** Mudanças grandes de layout: card que vira folha. */
  morph: { type: 'spring', visualDuration: 0.5, bounce: 0.1 },
  /** Elementos que "assentam": slots, ícones. Um pouco mais de vida. */
  lively: { type: 'spring', visualDuration: 0.35, bounce: 0.32 },
  /** Movimento físico contínuo (cursor, inclinação, magnetismo). */
  follow: { stiffness: 380, damping: 32, mass: 0.6 },
  soft: { stiffness: 140, damping: 22, mass: 0.8 },
}

export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
}

/**
 * Transição de página.
 * O contêiner anima SÓ transform. Quem faz fade são os filhos com as variantes
 * `fadeUp`, porque opacidade num ancestral desliga o backdrop-filter do vidro.
 */
export const page = {
  hidden: { y: 18 },
  show: {
    y: 0,
    transition: { ...spring.smooth, staggerChildren: 0.06, delayChildren: 0.02 },
  },
  exit: {
    y: -10,
    transition: { duration: 0.18, ease: ease.out },
  },
}

export const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: spring.smooth },
  exit: { opacity: 0, y: -6, transition: { duration: 0.16, ease: ease.out } },
}

/** Entrada escalonada para itens de grade. Use `custom={index}`. */
export const gridItem = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...spring.smooth, delay: Math.min(i, 16) * 0.035 },
  }),
  exit: { opacity: 0, scale: 0.98, transition: { duration: 0.14 } },
}
