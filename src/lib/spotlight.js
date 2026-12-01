/**
 * Atualiza --mx/--my no elemento com a posição do cursor relativa a ele.
 * O CSS de .glass/.lit usa essas variáveis para acender a aresta e o brilho.
 * Não causa re-render: escreve direto no style.
 */
export function spotlight(e) {
  if (e.pointerType === 'touch') return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
  return r
}
