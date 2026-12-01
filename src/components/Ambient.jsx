import { useEffect } from 'react'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { spring } from '../motion/tokens'
import './Ambient.css'

/**
 * Iluminação do site.
 * Três luzes azuis se movem devagar atrás de tudo, e uma quarta segue o cursor.
 * O vidro desfoca essa luz, então cada painel muda sutilmente conforme você
 * se move pela página.
 */
export function Ambient() {
  const reduce = useReducedMotion()
  const mx = useMotionValue(-2000)
  const my = useMotionValue(-2000)
  const sx = useSpring(mx, spring.soft)
  const sy = useSpring(my, spring.soft)

  useEffect(() => {
    if (reduce) return
    const onMove = (e) => {
      if (e.pointerType === 'touch') return
      mx.set(e.clientX)
      my.set(e.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [mx, my, reduce])

  const cursorTransform = useMotionTemplate`translate3d(${sx}px, ${sy}px, 0)`

  return (
    <div className="ambient" aria-hidden="true">
      <div className="ambient__light ambient__light--a" />
      <div className="ambient__light ambient__light--b" />
      <div className="ambient__light ambient__light--c" />
      {!reduce && <motion.div className="ambient__cursor" style={{ transform: cursorTransform }} />}
      <div className="ambient__grid" />
    </div>
  )
}
