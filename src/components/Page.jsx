import { useEffect } from 'react'
import { motion } from 'motion/react'
import { fadeUp, page } from '../motion/tokens'

/**
 * Contêiner de página. Anima só transform (ver motion/tokens.js).
 * Os filhos que devem aparecer em sequência usam <Reveal>.
 */
export function Page({ title, className = '', children }) {
  useEffect(() => {
    document.title = title ? `${title} | Worldtable` : 'Worldtable: conteúdo para Minecraft'
  }, [title])

  return (
    <motion.main
      id="conteudo"
      className={`page ${className}`}
      variants={page}
      initial="hidden"
      animate="show"
      exit="exit"
    >
      {children}
    </motion.main>
  )
}

/** Bloco que entra com fade + subida, na vez dele dentro da página. */
export function Reveal({ as = 'div', className, children, ...rest }) {
  const Comp = motion[as]
  return (
    <Comp className={className} variants={fadeUp} {...rest}>
      {children}
    </Comp>
  )
}
