import { useLayoutEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

const MAX_SIZE = 340
const RADIUS = 240

export function HeroTitle({ text = 'Worldtable' }) {
  const reduce = useReducedMotion()
  const title = useRef(null)
  const probe = useRef(null)
  const centers = useRef([])
  const frame = useRef(null)
  const pointer = useRef(null)

  useLayoutEffect(() => {
    const element = title.current
    let active = true
    function fit() {
      if (!active) return
      const available = element.parentElement.clientWidth
      const width = probe.current.offsetWidth
      if (!available || !width) return
      const size = parseFloat(getComputedStyle(element).fontSize)
      const nextSize = Math.min(MAX_SIZE, size * available * 0.985 / width)
      if (Math.abs(nextSize - size) > 1) element.style.fontSize = `${nextSize}px`

      centers.current = Array.from(element.querySelectorAll('.hero-title__ch'), (letter) => ({
        center: letter.offsetLeft + letter.offsetWidth / 2,
        glow: letter.lastElementChild,
      }))
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element.parentElement)
    document.fonts?.ready.then(fit)
    return () => {
      active = false
      observer.disconnect()
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
  }, [text])

  function move(event) {
    if (reduce || event.pointerType !== 'mouse') return
    pointer.current = event.clientX
    if (frame.current !== null) return
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      const x = pointer.current - title.current.getBoundingClientRect().left
      for (const { center, glow } of centers.current) {
        const distance = Math.max(0, 1 - Math.abs(x - center) / RADIUS)
        const opacity = String(Math.round(distance * distance * 20) / 20)
        if (glow.style.opacity !== opacity) glow.style.opacity = opacity
      }
    })
  }

  function reset() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    for (const { glow } of centers.current) glow.style.removeProperty('opacity')
  }

  return (
    <h1 ref={title} className="hero-title" aria-label={text} onPointerMove={move}
      onPointerLeave={reset} onPointerCancel={reset}>
      <span ref={probe} className="hero-title__probe" aria-hidden="true">{text}</span>
      {[...text].map((char, index) => (
        <span key={index} className="hero-title__ch" aria-hidden="true"
          style={{ animationDelay: `${100 + index * 45}ms` }}>
          <span className="hero-title__base">{char}</span>
          <span className="hero-title__glow">{char}</span>
        </span>
      ))}
    </h1>
  )
}