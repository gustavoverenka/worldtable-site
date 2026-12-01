import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { formatBytes } from '../lib/format'
import { spring } from '../motion/tokens'
import { useMagnetic } from '../hooks/useMagnetic'
import { Icon } from './Icon'

/**
 * Botão de download com micro-interação:
 * a seta cai na bandeja, vira um check, o rótulo confirma e tudo volta.
 * Não finge progresso: o navegador cuida do download real.
 */
export function DownloadButton({ version, variant = 'primary', compact = false, label = 'Baixar' }) {
  const reduce = useReducedMotion()
  const magnet = useMagnetic(0.2)
  const [done, setDone] = useState(false)
  const file = version?.files?.find((f) => f.primary) || version?.files?.[0]

  useEffect(() => {
    if (!done) return
    const id = setTimeout(() => setDone(false), 2600)
    return () => clearTimeout(id)
  }, [done])

  if (!file) {
    return (
      <button type="button" className={`btn btn--${variant === 'primary' ? 'primary' : 'glass'}`} disabled>
        Sem arquivo
      </button>
    )
  }

  const text = done ? 'Download iniciado' : label

  return (
    <motion.a
      {...(variant === 'primary' ? magnet : {})}
      href={file.url}
      download={file.filename}
      className={`btn btn--${variant === 'primary' ? 'primary' : 'glass'} dl-btn`}
      data-cursor="snap"
      data-done={done}
      onClick={() => setDone(true)}
      aria-label={compact ? `${label} ${file.filename}` : undefined}
      title={`${file.filename} (${formatBytes(file.size)})`}
      layout={!compact && !reduce}
      whileTap={{ scale: 0.95 }}
      transition={spring.snappy}
      style={{ borderRadius: 999 }}
    >
      <motion.span layout="position" className="dl-btn__icon">
        <AnimatePresence mode="popLayout" initial={false}>
          {done ? (
            <motion.span
              key="check"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={spring.lively}
              style={{ display: 'grid' }}
            >
              <Icon name="check" strokeWidth={2.4} />
            </motion.span>
          ) : (
            <motion.span
              key="arrow"
              initial={{ y: -14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 14, opacity: 0, transition: { duration: 0.18 } }}
              transition={spring.lively}
              style={{ display: 'grid' }}
            >
              <Icon name="download" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
      {!compact && (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={text}
            layout="position"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.12 } }}
            transition={spring.smooth}
          >
            {text}
          </motion.span>
        </AnimatePresence>
      )}
    </motion.a>
  )
}
