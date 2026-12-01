import { useState } from 'react'
import { motion } from 'motion/react'

/**
 * Ícone do projeto. Sem imagem (ou se ela falhar), mostra a inicial num bloco.
 * Aceita layoutId para a transição card -> folha.
 */
export function ProjectIcon({ src, title = '', size = 48, layoutId, radius }) {
  const [failed, setFailed] = useState(false)
  const r = radius ?? Math.round(size * 0.22)
  const style = { width: size, height: size, borderRadius: r }

  return (
    <motion.span layoutId={layoutId} className="project-icon" style={style} transition={{ type: 'spring', visualDuration: 0.5, bounce: 0.1 }}>
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <span className="project-icon__fallback" style={{ fontSize: size * 0.56 }}>
          {title.trim().charAt(0).toUpperCase() || '?'}
        </span>
      )}
    </motion.span>
  )
}
