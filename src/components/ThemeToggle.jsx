import { motion } from 'motion/react'
import { useTheme } from '../hooks/useTheme'
import { useMagnetic } from '../hooks/useMagnetic'
import { spring } from '../motion/tokens'

/**
 * Sol que vira lua. A troca de tema se espalha em círculo a partir do botão.
 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const magnetic = useMagnetic(0.35)
  const dark = theme === 'dark'

  function onClick(e) {
    const r = e.currentTarget.getBoundingClientRect()
    toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  return (
    <motion.button
      {...magnetic}
      type="button"
      className="btn btn--glass btn--icon"
      data-cursor="snap"
      onClick={onClick}
      aria-label={dark ? 'Mudar para o tema branco' : 'Mudar para o tema preto'}
      whileTap={{ scale: 0.9 }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <mask id="wt-moon">
          <rect width="24" height="24" fill="#fff" />
          <motion.circle
            r="7"
            fill="#000"
            initial={false}
            animate={{ cx: dark ? 17 : 30, cy: dark ? 7 : 0 }}
            transition={spring.smooth}
          />
        </mask>
        <motion.circle
          cx="12"
          cy="12"
          fill="currentColor"
          mask="url(#wt-moon)"
          initial={false}
          animate={{ r: dark ? 8 : 4.5 }}
          transition={spring.lively}
        />
        <motion.g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={false}
          animate={{ scale: dark ? 0 : 1, rotate: dark ? -90 : 0, opacity: dark ? 0 : 1 }}
          style={{ originX: '12px', originY: '12px', transformBox: 'view-box' }}
          transition={spring.lively}
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="12" y1="2.5" x2="12" y2="4.5" transform={`rotate(${deg} 12 12)`} />
          ))}
        </motion.g>
      </svg>
    </motion.button>
  )
}
