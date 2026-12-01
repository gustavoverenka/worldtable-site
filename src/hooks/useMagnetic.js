import { useRef } from 'react'
import { useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { spring } from '../motion/tokens'

/**
 * Faz um elemento "puxar" levemente na direção do cursor.
 * Retorna props para espalhar num motion.* : {...magnetic}
 *
 * @param {number} strength fração da distância até o centro (0.2 a 0.4 fica bom)
 */
export function useMagnetic(strength = 0.28) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, spring.follow)
  const sy = useSpring(y, spring.follow)

  function onPointerMove(e) {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }

  function onPointerLeave() {
    x.set(0)
    y.set(0)
  }

  return { ref, style: { x: sx, y: sy }, onPointerMove, onPointerLeave }
}
