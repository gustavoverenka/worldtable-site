import { Link } from 'react-router'
import { Page, Reveal } from '../components/Page'
import { PixelIcon } from '../components/PixelIcon'

export function NotFound() {
  return (
    <Page title="Página não encontrada">
      <section className="container notfound">
        <Reveal className="notfound__icon">
          <PixelIcon name="datapack" size={64} assemble />
        </Reveal>
        <Reveal as="h1" className="section-title">
          Essa página não existe
        </Reveal>
        <Reveal as="p" className="section-sub">
          O endereço pode estar errado ou o conteúdo mudou de lugar.
        </Reveal>
        <Reveal>
          <Link to="/" className="btn btn--primary" data-cursor="snap">
            Voltar ao início
          </Link>
        </Reveal>
      </section>
    </Page>
  )
}
