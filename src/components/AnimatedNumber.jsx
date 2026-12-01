import { useEffect } from 'react'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'

/** Número que "rola" até o valor novo quando muda. */
export function AnimatedNumber({ value = 0, format = (n) => Math.round(n).toLocaleString('pt-BR'), className }) {
  const reduce = useReducedMotion()
  const mv = useSpring(value, { stiffness: 90, damping: 22 })
  const text = useTransform(mv, (n) => format(n))

  useEffect(() => {
    if (reduce) mv.jump(value)
    else mv.set(value)
  }, [value, reduce, mv])

  return <motion.span className={className}>{text}</motion.span>
}
