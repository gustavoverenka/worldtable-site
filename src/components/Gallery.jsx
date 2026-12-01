import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { spring } from '../motion/tokens'
import { Icon } from './Icon'

/**
 * Galeria com lightbox. A miniatura cresce até a tela cheia (layoutId).
 * O lightbox vai para o <body> via portal: dentro da folha, o backdrop-filter
 * do vidro prenderia um elemento fixed dentro dela.
 */
export function Gallery({ images = [] }) {
  const [open, setOpen] = useState(null)
  const sorted = [...images].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.ordering - b.ordering)

  if (!sorted.length) return <p className="muted">Esse projeto ainda não tem imagens.</p>

  return (
    <>
      <ul className="gallery">
        {sorted.map((img, i) => (
          <li key={img.url}>
            <button type="button" className="gallery__thumb" data-cursor="card" data-cursor-label="Ampliar" onClick={() => setOpen(i)}>
              <motion.img layoutId={`gal-${img.url}`} src={img.url} alt={img.title || ''} loading="lazy" decoding="async" style={{ borderRadius: 14 }} transition={spring.morph} />
            </button>
            {img.title && <p className="gallery__caption">{img.title}</p>}
          </li>
        ))}
      </ul>
      {createPortal(
        <AnimatePresence>
          {open !== null && <Lightbox images={sorted} index={open} setIndex={setOpen} onClose={() => setOpen(null)} />}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

function Lightbox({ images, index, setIndex, onClose }) {
  const img = images[index]
  const [dir, setDir] = useState(0)

  function go(step) {
    setDir(step)
    setIndex((index + step + images.length) % images.length)
  }

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={img.title || 'Imagem da galeria'}>
      <motion.div className="lightbox__scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.img
          key={img.url}
          layoutId={dir === 0 ? `gal-${img.url}` : undefined}
          src={img.url}
          alt={img.title || ''}
          className="lightbox__img"
          custom={dir}
          initial={dir === 0 ? undefined : { opacity: 0, x: dir * 80 }}
          animate={{ opacity: 1, x: 0 }}
          exit={dir === 0 ? undefined : { opacity: 0, x: dir * -80 }}
          transition={spring.morph}
          style={{ borderRadius: 18 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.4}
          onDragEnd={(_, info) => {
            if (info.offset.x < -80) go(1)
            else if (info.offset.x > 80) go(-1)
          }}
        />
      </AnimatePresence>
      {img.description && <p className="lightbox__caption">{img.description}</p>}
      <button type="button" className="btn btn--glass btn--icon lightbox__close" data-cursor="snap" onClick={onClose} aria-label="Fechar">
        <Icon name="close" />
      </button>
      {images.length > 1 && (
        <>
          <button type="button" className="btn btn--glass btn--icon lightbox__nav lightbox__nav--prev" data-cursor="snap" onClick={() => go(-1)} aria-label="Imagem anterior">
            <Icon name="arrowLeft" />
          </button>
          <button type="button" className="btn btn--glass btn--icon lightbox__nav lightbox__nav--next" data-cursor="snap" onClick={() => go(1)} aria-label="Próxima imagem">
            <Icon name="arrowRight" />
          </button>
        </>
      )}
    </div>
  )
}
