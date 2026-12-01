import { lazy, Suspense, useEffect, useState } from 'react'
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

function RouteLoading() {
  return <div id="conteudo" className="container page" role="status">Carregando�</div>
}

/**
 * Rotas com "localização de fundo":
 * quando um card é clicado, a página atual continua montada embaixo e o
 * projeto abre por cima como uma folha. Assim o card e a folha existem ao
 * mesmo tempo e o layoutId consegue transformar um no outro.
 * Abrindo o link direto (/projeto/x), o projeto vira uma página normal.
 */
export function App() {
  const location = useLocation()
  const background = location.state?.backgroundLocation
  const [searchOpen, setSearchOpen] = useState(false)

  // Só a primeira parte da rota decide a transição de página.
  // Trocar de /explorar/mod para /explorar/plugin anima a grade, não a página.
  const base = background || location
  const pageKey = base.pathname.split('/')[1] || 'home'

  const sheetSlug = background ? location.pathname.match(/^\/projeto\/([^/]+)/)?.[1] : null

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

  return (
    <>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <Ambient />
      <Nav onOpenSearch={() => setSearchOpen(true)} />

      <LayoutGroup>
        <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo(0, 0)}>
          <Routes location={base} key={pageKey}>
            <Route path="/" element={<Home />} />
            <Route path="/explorar/:type" element={<Suspense fallback={<RouteLoading />}><Explore /></Suspense>} />
            <Route path="/busca" element={<Suspense fallback={<RouteLoading />}><Explore /></Suspense>} />
            <Route path="/projeto/:slug" element={<Suspense fallback={<RouteLoading />}><ProjectPage /></Suspense>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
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
      </LayoutGroup>

      <Footer />
      <Spotlight open={searchOpen} onClose={() => setSearchOpen(false)} />
      <Cursor />
    </>
  )
}
