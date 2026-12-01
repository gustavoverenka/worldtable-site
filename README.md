# Worldtable

Plataforma para encontrar mods, modpacks, resource packs, data packs e plugins
de Minecraft. Projeto de Front-End com React, Vite e Framer Motion (`motion`).
Os dados vêm da API pública do [Modrinth](https://docs.modrinth.com/api/).

## Como rodar

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # gera a pasta dist/
npm run preview   # serve o build
```

Requer Node 20 ou mais novo. Não precisa de chave de API.

> Hospedagem: como o site usa rotas no navegador (`/explorar/mod`, `/projeto/sodium`),
> configure o servidor para responder `index.html` em qualquer rota
> (no Vercel/Netlify isso é um "rewrite" para `/index.html`).

## Páginas

| Rota                 | O que faz                                                                 |
|----------------------|---------------------------------------------------------------------------|
| `/`                  | Hero com a mesa de trabalho, "Mais baixados" e "Atualizados agora"         |
| `/explorar/:tipo`    | Grade com filtros de versão, loader e ordenação. `tipo`: mod, modpack, resourcepack, datapack, plugin |
| `/busca?q=`          | Busca em todas as categorias                                              |
| `/projeto/:slug`     | Detalhe. Vindo de um card, abre como folha por cima; pelo link direto, como página |

Os filtros moram na URL (`?q=&v=&l=&s=`), então qualquer busca pode ser compartilhada.

## Atalhos

- `⌘K` / `Ctrl K` ou `/`: busca rápida
- `Esc`: fecha a busca, a folha do projeto ou a imagem ampliada
- Setas: navegam na busca rápida, nas abas, nas listas e na galeria

## Estrutura

```
src/
  main.jsx            provedores (React Query, tema, MotionConfig, router)
  App.jsx             rotas, transição de página, folha do projeto
  motion/tokens.js    springs e variantes compartilhadas
  styles/
    tokens.css        cores, tipografia, espaços e raios dos dois temas
    glass.css         sistema de vidro, botões, controle segmentado
    base.css          reset, foco, troca de tema, movimento reduzido
  lib/
    modrinth.js       cliente da API
    queries.js        hooks do React Query
    categories.js     categorias e como viram filtros na API
    format.js         números, datas e tamanhos em pt-BR
  hooks/              tema, magnetismo, debounce
  components/         cursor, iluminação, nav, cards, mesa de trabalho...
  pages/              Home, Explore, Project, NotFound
```

## Decisões de design

Veja `DESIGN.md` para paleta, tipografia e conceito. Os pontos técnicos mais importantes:

- **Tema preto e branco com os mesmos tokens.** Nenhum componente usa cor fixa;
  `[data-theme]` no `<html>` troca só os valores. A troca usa a View Transitions API
  para uma revelação circular a partir do botão.
- **Vidro e opacidade não se misturam.** `backdrop-filter` para de desfocar a
  página quando um ancestral tem `opacity < 1`. Por isso as páginas animam só
  `transform`, e cada painel de vidro anima a própria opacidade.
- **Cursor próprio só com mouse.** Em toque, o cursor do sistema continua. O
  cursor lê `data-cursor` nos elementos: `snap` (toma a forma do botão),
  `card` (mostra "Abrir"), e infere links e campos de texto sozinho.
- **Card → folha.** O projeto abre por cima da página atual, que continua montada.
  Card e folha compartilham `layoutId` no contêiner, ícone e título.
- **Movimento reduzido.** `MotionConfig reducedMotion="user"` e regras CSS
  desligam movimento de transform, deriva das luzes e a revelação do tema.

## Sobre a API

- Limite do Modrinth: 300 requisições por minuto por IP. O React Query guarda
  respostas em cache por 5 minutos e não refaz busca ao trocar de aba.
- O Modrinth pede um `User-Agent` próprio, mas o navegador não deixa o
  JavaScript mudar esse cabeçalho. Em apps de navegador isso é normal.
- Plugins e data packs são filtrados pelos loaders nas categorias
  (`categories:paper`, `categories:datapack`...), como o site do Modrinth faz.

Não é um produto oficial do Minecraft. Não aprovado nem associado à Mojang ou à Microsoft.
