# Worldtable

Plataforma para encontrar mods, modpacks, resource packs, data packs e plugins
de Minecraft. Projeto de Front-End com React, Vite e Framer Motion (`motion`).
Os dados vêm da API pública do [Modrinth](https://docs.modrinth.com/api/).

## Como rodar

Use Node 24 ou mais recente e Docker Compose. O catálogo consulta o Modrinth sem chave de API.

1. Rode `npm ci` e `docker compose up -d --wait`.
2. Copie `.env.example` para `.env`. Gere o valor de `BETTER_AUTH_SECRET` com
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Rode `npm run db:migrate`.
4. Em dois terminais, rode `npm run dev:api` e `npm run dev`.
5. Abra [WorldTable](http://127.0.0.1:5173). Os e-mails de confirmação e recuperação chegam
   à caixa local do [Mailpit](http://127.0.0.1:18025).

`npm run build` compila o site e a API. `npm run preview` serve apenas o frontend. Com o banco e o Mailpit ativos,
rode `npm run test:integration` para verificar os fluxos de autenticação.
Para publicar com cadastro e e-mail reais, siga [Publicar na Vercel](docs/vercel.md).
Para operar um servidor próprio, veja [Configuração de contas e e-mail](docs/contas.md).

## Páginas

| Rota                 | O que faz                                                                 |
|----------------------|---------------------------------------------------------------------------|
| `/`                  | Hero com a mesa de trabalho, "Mais baixados" e "Atualizados agora"         |
| `/explorar/:tipo`    | Grade com filtros de versão, loader e ordenação. `tipo`: mod, modpack, resourcepack, datapack, plugin |
| `/busca?q=`          | Busca em todas as categorias                                              |
| `/projeto/:slug`     | Detalhe. Vindo de um card, abre como folha por cima; pelo link direto, como página |
| `/entrar`, `/criar-conta` | Login e cadastro |
| `/verificar-email`   | Confirmação por código de seis dígitos |
| `/recuperar-senha`, `/redefinir-senha` | Recuperação por link de uso único |
| `/conta`            | Sessão, dados da conta e saída |

A busca e as versões dos projetos podem ser consultadas sem conta. Os botões de download do WorldTable
exigem uma sessão com e-mail confirmado. O arquivo é entregue pelo CDN público do Modrinth após a validação.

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
  pages/              Home, Explore, Project, Auth, Account, NotFound
server/               Fastify, Better Auth, migrações PostgreSQL e envio SMTP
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
