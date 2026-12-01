import { useEffect, useLayoutEffect, useRef } from 'react'
import { motion, useMotionTemplate, useReducedMotion, useSpring } from 'motion/react'

/**
 * "Worldtable" em Handjet, uma fonte feita de blocos.
 *
 * Na entrada, cada letra se monta: começa com blocos soltos e finos
 * (ELSH alto, peso 100) e assenta em blocos sólidos.
 * Depois, as letras perto do cursor mudam a FORMA dos blocos (eixo ELSH)
 * e ganham peso, como se o cursor fosse uma fonte de calor.
 */

const REST = { elsh: 0, wght: 640 }
const NEAR = { elsh: 9, wght: 900 }
const START = { elsh: 16, wght: 120 }
const RADIUS = 280
const MAX_SIZE = 340

export function HeroTitle({ text = 'Worldtable' }) {
  const reduce = useReducedMotion()
  const letters = useRef([])
  const ready = useRef(false)
  const chars = [...text]
  const h1 = useRef(null)
  const probe = useRef(null)

  // Ajusta o tamanho para o título ocupar exatamente a largura disponível,
  // seja qual for a fonte carregada. Mede uma cópia invisível no peso final,
  // porque durante a entrada as letras ainda estão finas.
  useLayoutEffect(() => {
    const el = h1.current
    const pr = probe.current
    if (!el || !pr) return
    function fit() {
      const available = el.parentElement.clientWidth
      const size = parseFloat(getComputedStyle(el).fontSize)
      const width = pr.getBoundingClientRect().width
      if (!available || !width) return
      el.style.fontSize = `${Math.min(MAX_SIZE, (size * available * 0.985) / width)}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement)
    document.fonts?.ready.then(fit)
    document.fonts?.addEventListener?.('loadingdone', fit)
    return () => {
      ro.disconnect()
      document.fonts?.removeEventListener?.('loadingdone', fit)
    }
  }, [])

  useEffect(() => {
    if (reduce) {
      ready.current = true
      return
    }
    const id = setTimeout(() => (ready.current = true), 450 + chars.length * 70)
    return () => clearTimeout(id)
  }, [reduce, chars.length])

  useEffect(() => {
    if (reduce) return
    function onMove(e) {
      if (!ready.current) return
      for (const l of letters.current) {
        if (!l) continue
        const r = l.el.getBoundingClientRect()
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))
        const t = Math.max(0, 1 - d / RADIUS)
        const ease = t * t * (3 - 2 * t) // smoothstep
        l.elsh.set(REST.elsh + (NEAR.elsh - REST.elsh) * ease)
        l.wght.set(REST.wght + (NEAR.wght - REST.wght) * ease)
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reduce])

  return (
    <h1 ref={h1} className="hero-title" aria-label={text}>
      <span ref={probe} className="hero-title__probe" aria-hidden="true">
        {text}
      </span>
      {chars.map((ch, i) => (
        <Letter
          key={i}
          ch={ch}
          index={i}
          reduce={reduce}
          register={(api) => (letters.current[i] = api)}
        />
      ))}
    </h1>
  )
}

function Letter({ ch, index, reduce, register }) {
  const ref = useRef(null)
  const elsh = useSpring(reduce ? REST.elsh : START.elsh, { stiffness: 140, damping: 18 })
  const wght = useSpring(reduce ? REST.wght : START.wght, { stiffness: 140, damping: 20 })
  const fvs = useMotionTemplate`"ELSH" ${elsh}, "wght" ${wght}`

  useEffect(() => {
    register({ el: ref.current, elsh, wght })
    if (reduce) return
    const id = setTimeout(() => {
      elsh.set(REST.elsh)
      wght.set(REST.wght)
    }, 260 + index * 70)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <motion.span
      ref={ref}
      aria-hidden="true"
      className="hero-title__ch"
      style={{ fontVariationSettings: fvs }}
      initial={reduce ? false : { opacity: 0, y: '0.35em', filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ type: 'spring', visualDuration: 0.7, bounce: 0.22, delay: 0.12 + index * 0.07 }}
    >
      {ch}
    </motion.span>
  )
}
