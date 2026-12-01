import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { Page, Reveal } from '../components/Page'
import { HeroTitle } from '../components/HeroTitle'
import { CraftingTable } from '../components/CraftingTable'
import { SearchBar } from '../components/SearchBar'
import { Shelf } from '../components/Shelf'
import { RecentList } from '../components/RecentList'
import { fadeUp } from '../motion/tokens'
import './Home.css'

export function Home() {
  const hero = useRef(null)
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })

  // Parallax: o título sobe mais devagar que a mesa, criando profundidade.
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '28%'])
  const titleOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const tableY = useTransform(scrollYProgress, [0, 1], [0, -60])

  return (
    <Page className="home">
      <section ref={hero} className="hero container">
        <motion.div style={{ y: titleY, opacity: titleOpacity }}>
          <HeroTitle />
        </motion.div>

        <div className="hero__row">
          <div className="hero__copy">
            <Reveal as="p" className="hero__lede">
              Mods, modpacks, resource packs, data packs e plugins para Minecraft. Filtre por versão do jogo e
              loader, veja o que mudou em cada versão e baixe direto do Modrinth.
            </Reveal>
            <SearchBar variants={fadeUp} />
            <Reveal as="p" className="hero__hint">
              Dica: aperte <span className="kbd">/</span> em qualquer página para buscar.
            </Reveal>
          </div>

          <motion.div className="hero__table" style={{ y: tableY }}>
            <CraftingTable />
          </motion.div>
        </div>
      </section>

      <Shelf />
      <RecentList />
    </Page>
  )
}
