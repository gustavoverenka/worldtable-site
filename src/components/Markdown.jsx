import { lazy, Suspense } from 'react'

const MarkdownContent = lazy(() => import('./MarkdownContent'))

export function Markdown({ children }) {
  return (
    <Suspense fallback={<p className="muted" role="status">Carregando descrição…</p>}>
      <MarkdownContent>{children}</MarkdownContent>
    </Suspense>
  )
}
