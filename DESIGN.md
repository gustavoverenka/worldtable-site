# Worldtable: plano de design

## Conceito
"Worldtable" = mundo + mesa de trabalho (crafting table). O site é uma bancada de
vidro onde o jogador monta o próprio Minecraft. A ideia aparece em três lugares:

1. **Hero**: uma grade 3x3 de vidro, como uma mesa de trabalho. Cada categoria é
   um ingrediente; o slot de resultado mostra o que você vai explorar.
2. **Tipografia**: o título usa uma fonte modular de pixels (Handjet) cujos
   "blocos" mudam de forma com o cursor por meio do eixo variável `ELSH`.
3. **Cursor**: um ponto e um anel. Em links o anel gira e vira um diamante;
   em botões ele toma a forma do próprio botão, como o ponteiro do iPadOS.

## Cores
| Nome      | Escuro                 | Claro                  | Uso                              |
|-----------|------------------------|------------------------|----------------------------------|
| Obsidiana | `#000000`              | —                      | Fundo do tema preto              |
| Neve      | —                      | `#FFFFFF`              | Fundo do tema branco             |
| Lápis     | `#4A74FF`              | `#2350FF`              | Acento: ações, foco, estado ativo|
| Diamante  | `#7BE7FF`              | `#22B8E0`              | Brilho da luz e reflexos         |
| Vidro     | branco 5,5%            | branco 58%             | Superfícies                      |
| Aresta    | branco 14%             | tinta 9%               | Borda de 1px do vidro            |

O azul nunca é fundo: ele é **luz**. Três fontes de luz azul andam devagar atrás
do vidro e o cursor carrega uma quarta. É isso que o desfoque do vidro revela.

## Tipografia
- **Handjet** (display): títulos, números de estatística. Pixel modular, variável
  em peso (`wght`), forma do elemento (`ELSH`) e agrupamento (`ELGR`).
- **Geologica** (texto e interface): grotesca humanista, legível em tamanhos pequenos.
- Escala: 12 / 14 / 16 / 18 / 22 / 28 / 40 / display fluido até 272px.
- Texto corrido com no máximo ~68 caracteres por linha.

## Raios (hierarquia, não decoração)
- 6px: slots e chips de pixel (o que é "bloco" fica quadrado)
- 20px: cards
- 28px: painéis e folhas
- pílula: navegação e controles segmentados

## Layout
```
        [ ▣ Worldtable   Mods  Modpacks  Resource packs  Data packs  Plugins   ⌘K  ◐ ]

  W O R L D T A B L E   (display, largura total, alinhado à esquerda)

  Texto de apoio                         ┌───┬───┬───┐
  [ Buscar mods, texturas, plugins  ⌘K ] │   │ ▣ │   │      ┌─────┐
                                         ├───┼───┼───┤  ──▶ │  ▣  │ Mods
                                         │ ▣ │ ▣ │ ▣ │      └─────┘ 284 mil projetos
                                         ├───┼───┼───┤
                                         │   │ ▣ │   │
                                         └───┴───┴───┘
  Mais baixados   [Mods|Modpacks|...]                         ‹  ›
  [ card com screenshot ] [ card ] [ card ] [ card ] →  (prateleira horizontal)

  Atualizados agora       (lista compacta, não cards)
```
Tudo alinhado à esquerda numa grade de 12 colunas com margem fluida.

## Motion
- Springs definidos por `visualDuration` + `bounce` (o modelo "response/damping" da Apple).
- Só `transform` e `opacity`. Nada de animar `width` em listas grandes.
- Movimento responde a ações: abrir, trocar, confirmar. Um único momento
  orquestrado no carregamento (o título se montando bloco a bloco).
- Card → folha de detalhe com `layoutId` (o card cresce até virar a página).
- `prefers-reduced-motion`: `MotionConfig reducedMotion="user"` + CSS.

### Cuidado técnico com vidro
`backdrop-filter` para de funcionar quando um **ancestral** tem `opacity < 1`,
`filter`, `mask` ou `clip-path`. Por isso as transições de página animam só
`transform` no contêiner, e cada painel de vidro anima a própria opacidade.
