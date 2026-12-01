import { motion } from 'motion/react'
import { spring } from '../motion/tokens'
import { PixelIcon } from './PixelIcon'

const COPY = {
  error: {
    title: 'Não foi possível falar com o Modrinth',
    body: 'Verifique sua conexão e tente de novo.',
    action: 'Tentar de novo',
  },
  limit: {
    title: 'Muitas buscas em pouco tempo',
    body: 'O Modrinth pausou as respostas por alguns segundos. Tente de novo em instantes.',
    action: 'Tentar de novo',
  },
  empty: {
    title: 'Nenhum projeto com esses filtros',
    body: 'Remova um filtro ou escolha outra versão do jogo.',
    action: 'Limpar filtros',
  },
  notFound: {
    title: 'Esse projeto não existe ou foi removido',
    body: 'Confira o endereço ou procure pelo nome na busca.',
    action: 'Voltar ao início',
  },
}

export function StateMessage({ kind = 'error', error, onRetry, onAction, title, body, action }) {
  const key = error?.status === 429 ? 'limit' : kind
  const copy = COPY[key]
  const handler = onAction || onRetry

  return (
    <motion.div
      className="state glass glass--1"
      role={kind === 'empty' ? 'status' : 'alert'}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={spring.smooth}
      style={{ borderRadius: 24 }}
    >
      <span className="state__icon">
        <PixelIcon name={kind === 'empty' ? 'datapack' : 'plugin'} size={36} assemble />
      </span>
      <div>
        <p className="state__title">{title || copy.title}</p>
        <p className="state__body">{body || copy.body}</p>
      </div>
      {handler && (
        <button type="button" className="btn btn--glass" data-cursor="snap" onClick={handler}>
          {action || copy.action}
        </button>
      )}
    </motion.div>
  )
}
