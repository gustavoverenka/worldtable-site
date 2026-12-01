import { Link } from 'react-router'
import { TYPE_LIST } from '../lib/categories'
import { Logo } from './Logo'
import './Footer.css'

export function Footer() {
  return (
    <footer className="footer container">
      <div className="footer__inner">
        <div className="footer__brand">
          <Logo />
          <p>Uma bancada para montar o seu Minecraft. Projeto de Front-End.</p>
        </div>
        <nav aria-label="Categorias" className="footer__nav">
          {TYPE_LIST.map((t) => (
            <Link key={t.id} to={`/explorar/${t.id}`}>
              {t.label}
            </Link>
          ))}
        </nav>
        <p className="footer__legal">
          Dados fornecidos pela{' '}
          <a href="https://docs.modrinth.com/api/" target="_blank" rel="noreferrer">
            API do Modrinth
          </a>
          . Não é um produto oficial do Minecraft. Não aprovado nem associado à Mojang ou à Microsoft.
        </p>
      </div>
    </footer>
  )
}
