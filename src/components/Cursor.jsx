import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { spring } from '../motion/tokens'
import './Cursor.css'

/**
 * Cursor do Worldtable.
 *
 * Duas peças:
 *  - ponto: segue o mouse sem atraso (precisão)
 *  - anel:  segue com spring (sensação física) e muda de forma conforme o alvo
 *
 * Estados (definidos por data-cursor no elemento, ou inferidos):
 *  default   anel redondo
 *  link      anel gira 45° e vira um diamante
 *  snap      anel assume a forma do botão, como o ponteiro do iPadOS
 *  card      anel cresce e mostra o rótulo (data-cursor-label, padrão "Abrir")
 *  text      anel vira uma barra de digitação
 *  hidden    some (ex.: sobre imagens em tela cheia)
 */
export function Cursor() {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setEnabled(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('has-cursor', enabled)
    return () => document.documentElement.classList.remove('has-cursor')
  }, [enabled])

  return enabled ? <CursorInner /> : null
}

const RING = 30

function resolveTarget(el) {
  if (!el || !el.closest) return { kind: 'default' }
  const tagged = el.closest('[data-cursor]')
  if (tagged) {
    const kind = tagged.getAttribute('data-cursor')
    if (kind === 'snap') {
      const cs = getComputedStyle(tagged)
      return { kind, el: tagged, radius: parseFloat(cs.borderTopLeftRadius) || 12 }
    }
    return { kind, el: tagged, label: tagged.getAttribute('data-cursor-label') || 'Abrir' }
  }
  if (el.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]')) {
    return { kind: 'text' }
  }
  if (el.closest('a, button, [role="button"], [role="option"], [role="tab"], label, summary')) {
    return { kind: 'link' }
  }
  return { kind: 'default' }
}

function CursorInner() {
  const reduce = useReducedMotion()

  // Posição crua do ponteiro (ponto) e alvo do anel
  const px = useMotionValue(-100)
  const py = useMotionValue(-100)
  const tx = useMotionValue(-100)
  const ty = useMotionValue(-100)

  const follow = reduce ? { stiffness: 2000, damping: 120 } : spring.follow
  const rx = useSpring(tx, follow)
  const ry = useSpring(ty, follow)

  const [target, setTarget] = useState({ kind: 'default' })
  const [size, setSize] = useState({ w: RING, h: RING, r: RING / 2 })
  const [pressed, setPressed] = useState(false)
  const [visible, setVisible] = useState(false)
  const targetRef = useRef(target)

  useEffect(() => {
    let frame = null
    let pointer = null
    let showing = false

    function place(e) {
      const t = targetRef.current
      if (t.kind === 'snap' && t.el?.isConnected) {
        const r = t.el.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        // fica preso ao botão, mas inclina um pouco para o lado do mouse
        tx.set(cx + (e.clientX - cx) * 0.14)
        ty.set(cy + (e.clientY - cy) * 0.14)
      } else {
        tx.set(e.clientX)
        ty.set(e.clientY)
      }
    }

    function updatePointer() {
      frame = null
      px.set(pointer.clientX)
      py.set(pointer.clientY)
      place(pointer)
      if (!showing) {
        showing = true
        setVisible(true)
      }
    }

    function onMove(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return
      pointer = e
      if (frame === null) frame = requestAnimationFrame(updatePointer)
    }

    function onOver(e) {
      const next = resolveTarget(e.target)
      const prev = targetRef.current
      if (next.kind === prev.kind && next.el === prev.el) return
      targetRef.current = next
      setTarget(next)

      if (next.kind === 'snap') {
        const r = next.el.getBoundingClientRect()
        setSize({ w: r.width + 10, h: r.height + 10, r: next.radius + 5 })
      } else if (next.kind === 'card') {
        setSize({ w: 64, h: 64, r: 20 })
      } else if (next.kind === 'link') {
        setSize({ w: 40, h: 40, r: 9 })
      } else if (next.kind === 'text') {
        setSize({ w: 3, h: 26, r: 2 })
      } else {
        setSize({ w: RING, h: RING, r: RING / 2 })
      }
      place(e)
    }

    const onDown = () => setPressed(true)
    const onUp = () => setPressed(false)
    function onLeave() {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      showing = false
      setVisible(false)
    }

    function onEnter(e) {
      onMove(e)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)
    document.documentElement.addEventListener('pointerenter', onEnter)
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.documentElement.removeEventListener('pointerenter', onEnter)
    }
  }, [px, py, tx, ty])

  const { kind } = target
  const hideDot = kind === 'snap' || kind === 'card' || kind === 'text' || kind === 'hidden'

  return (
    <div className="cursor" aria-hidden="true" data-visible={visible}>
      <motion.div
        className="cursor__ring"
        data-kind={kind}
        style={{ x: rx, y: ry }}
        initial={false}
        animate={{
          width: size.w,
          height: size.h,
          borderRadius: size.r,
          rotate: kind === 'link' ? 45 : 0,
          scale: kind === 'hidden' ? 0 : pressed ? 0.82 : 1,
          opacity: kind === 'hidden' ? 0 : 1,
        }}
        transition={kind === 'snap' ? spring.morph : spring.lively}
      >
        <AnimatePresence>
          {kind === 'card' && (
            <motion.span
              className="cursor__label"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12 } }}
              transition={spring.snappy}
            >
              {target.label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div
        className="cursor__dot"
        style={{ x: px, y: py }}
        animate={{ scale: hideDot ? 0 : pressed ? 0.6 : 1 }}
        transition={spring.snappy}
      />
    </div>
  )
}
