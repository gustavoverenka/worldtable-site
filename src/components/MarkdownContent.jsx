import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'

/**
 * Descrição do projeto. O Modrinth aceita Markdown com HTML misturado,
 * então o HTML é interpretado (rehype-raw) e depois limpo (rehype-sanitize)
 * para não executar nada perigoso.
 */
const components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  img: ({ node, ...props }) => <img {...props} alt={props.alt || ''} loading="lazy" decoding="async" />,
}

export default function MarkdownContent({ children }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]} components={components}>
        {children || ''}
      </ReactMarkdown>
    </div>
  )
}
