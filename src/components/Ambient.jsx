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
    const onMove = (e) => {
      mx.set(e.clientX)
      my.set(e.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [mx, my])

  const cursorLight = useMotionTemplate`radial-gradient(520px circle at ${sx}px ${sy}px, var(--light-cursor), transparent 70%)`

  const drift = (frames, duration) =>
    reduce
      ? {}
      : {
          animate: frames,
          transition: { duration, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' },
        }

  return (
    <div className="ambient" aria-hidden="true">
      <motion.div
        className="ambient__light ambient__light--a"
        {...drift({ x: ['0vw', '18vw', '-6vw'], y: ['0vh', '14vh', '-8vh'], scale: [1, 1.15, 0.95] }, 34)}
      />
      <motion.div
        className="ambient__light ambient__light--b"
        {...drift({ x: ['0vw', '-22vw', '6vw'], y: ['0vh', '-10vh', '16vh'], scale: [1, 0.9, 1.1] }, 41)}
      />
      <motion.div
        className="ambient__light ambient__light--c"
        {...drift({ x: ['0vw', '12vw', '-14vw'], y: ['0vh', '-18vh', '4vh'] }, 47)}
      />
      <motion.div className="ambient__cursor" style={{ background: cursorLight }} />
      <div className="ambient__grid" />
    </div>
  )
}
