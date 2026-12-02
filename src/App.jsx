import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { AnimatePresence, LayoutGroup } from 'motion/react'
import { Ambient } from './components/Ambient'
import { Cursor } from './components/Cursor'
import { Nav } from './components/Nav'
import { Spotlight } from './components/Spotlight'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'

const Explore = lazy(() => import('./pages/Explore').then(({ Explore }) => ({ default: Explore })))
const loadProject = () => import('./pages/Project')
const ProjectPage = lazy(() => loadProject().then(({ ProjectPage }) => ({ default: ProjectPage })))
const ProjectSheet = lazy(() => loadProject().then(({ ProjectSheet }) => ({ default: ProjectSheet })))
const AuthPage = lazy(() => import('./pages/Auth').then(({ AuthPage }) => ({ default: AuthPage })))
const AccountPage = lazy(() => import('./pages/Account').then(({ AccountPage }) => ({ default: AccountPage })))
const authPaths = ['/entrar', '/criar-conta', '/verificar-email', '/recuperar-senha', '/redefinir-senha']

function RouteLoading({ message = 'Carregando…' }) {
  return <div id="conteudo" className="container page" role="status">{message}</div>
}

/**
 * Rotas com "localizaÃ§Ã£o de fundo":
 * quando um card Ã© clicado, a pÃ¡gina atual continua montada embaixo e o
 * projeto abre por cima como uma folha. Assim o card e a folha existem ao
 * mesmo tempo e o layoutId consegue transformar um no outro.
 * Abrindo o link direto (/projeto/x), o projeto vira uma pÃ¡gina normal.
 */
export function App() {
  const location = useLocation()
  // A ficha só deve animar de volta ao card quando o catálogo continua aberto.
  const downloadLogin = location.pathname === '/entrar' && location.state?.fromDownload === true
  const background = downloadLogin ? undefined : location.state?.backgroundLocation
  const [searchOpen, setSearchOpen] = useState(false)

  // SÃ³ a primeira parte da rota decide a transiÃ§Ã£o de pÃ¡gina.
  // Trocar de /explorar/mod para /explorar/plugin anima a grade, nÃ£o a pÃ¡gina.
  const base = background || location
  const pageKey = base.pathname.split('/')[1] || 'home'

  const sheetSlug = background ? location.pathname.match(/^\/projeto\/([^/]+)/)?.[1] : null

  useLayoutEffect(() => {
    if (downloadLogin) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [downloadLogin])

  useEffect(() => {
    function onKey(e) {
      const typing = e.target.closest?.('input, textarea, [contenteditable="true"]')
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setSearchOpen((o) => !o)
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const routes = (
    <Routes location={base} key={pageKey}>
      <Route path="/" element={<Home />} />
      <Route path="/explorar/:type" element={<Suspense fallback={<RouteLoading />}><Explore /></Suspense>} />
      <Route path="/busca" element={<Suspense fallback={<RouteLoading />}><Explore /></Suspense>} />
      <Route path="/projeto/:slug" element={<Suspense fallback={<RouteLoading />}><ProjectPage /></Suspense>} />
      {authPaths.map((path) => (
        <Route key={path} path={path} element={<Suspense fallback={<RouteLoading message={downloadLogin ? 'Abrindo a tela de login…' : undefined} />}><AuthPage /></Suspense>} />
      ))}
      <Route path="/conta" element={<Suspense fallback={<RouteLoading />}><AccountPage /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )

  return (
    <>
      <a href="#conteudo" className="skip-link">
        Pular para o conteÃºdo
      </a>
      <Ambient />
      <Nav onOpenSearch={() => setSearchOpen(true)} />

      <LayoutGroup>
        {downloadLogin ? routes : (
          <>
            <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
              {routes}
            </AnimatePresence>

            <Suspense fallback={null}>
              <AnimatePresence>
                {sheetSlug && (
                  <ProjectSheet
                    key="sheet"
                    slug={decodeURIComponent(sheetSlug)}
                    hit={location.state?.hit}
                    layoutKey={location.state?.layoutKey}
                    background={background}
                  />
                )}
              </AnimatePresence>
            </Suspense>
          </>
        )}
      </LayoutGroup>

      <Footer />
      <Spotlight open={searchOpen} onClose={() => setSearchOpen(false)} />
      <Cursor />
    </>
  )
}
