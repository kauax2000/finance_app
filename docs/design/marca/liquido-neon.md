# O líquido neon · material para a identidade da marca

Pesquisa e decisões de 04/12/2026. O dono quer usar este material na definição da marca Well
Finance, que vem depois. Guarde aqui tudo o que for feito com este efeito.

## Origem

A referência é o Spotify Wrapped 2026 (a "Retrospectiva 2026"). O dono gostou do efeito "meio
líquido, meio luzes neon" e pediu o mesmo efeito com o nosso arco-íris.

Fontes consultadas:

- Imprensa do Spotify: `newsroom.spotify.com/media-kit/2026-wrapped-media-kit/`.
- GIFs do media kit: `listener_experience/intro.gif`, Sound Status, Top Song Journey e Listening Age.
- Creative Review, "Spotify launches Wrapped 2026 with global campaign". O texto descreve a direção de
  arte como "psychedelic art direction and a neon colour palette".
- Fast Company, "Inside the design of Spotify Wrapped 2026".

## O que compõe o efeito

1. **Não são linhas desenhadas.** O Wrapped desenha formas em branco sobre preto, borradas forte:
   texto, logo e gotas.
2. **Um mapa de gradiente em faixas lê o brilho.** Cada pixel escolhe uma cor numa rampa
   "térmica": preto → índigo/violeta → periwinkle → ciano → fio verde-oliva → menta → núcleo
   amarelo/laranja. As faixas são largas e macias.
3. **Há um fio de contorno entre as faixas.** É fino e verde-oliva, e lê como topografia.
4. **Arcos concêntricos saem de um ponto**, a logo, como ondas de rádio.
5. **Tem grão**, fino e monocromático, por cima de tudo.
6. **O movimento:**
   - os arcos pulsam na batida da música;
   - as formas derretem e seguem o dedo;
   - o texto aparece "derretido" no campo.

## Como fazer na web

Os protótipos estão em [`docs/design/cartoes/well-finance-liquido-opcoes.html`](../cartoes/well-finance-liquido-opcoes.html),
um ao lado do outro.

| Técnica | Fidelidade | Custo | Onde serve |
| --- | --- | --- | --- |
| **A · Shader WebGL** | Alta: faixas, fio, arcos, grão, movimento e ponteiro | GPU em quadro contínuo; ~16 contextos por página | Hero, abertura, campo de marca, telas de vitrine |
| **B · Filtro SVG** (`feGaussianBlur` + `feComponentTransfer type="discrete"`) | Faixas fiéis; sem o fio nem o ponteiro | Animado pesa no iPhone; parado é barato | Imagens paradas, ilustrações |
| **C · Manchas CSS** com grão | Degradê macio, sem as faixas | Quase zero | Fundo discreto em quantidade |
| **D · Degradê radial em faixas + `feDisplacementMap`** (a opção A do cartão) | Faixas líquidas paradas, nas cores dos tokens | Um filtro parado por peça | Cartão, superfícies paradas |

O shader do protótipo A é a receita do movimento:

- um ruído fbm deformado por outro fbm;
- os arcos `sin(d*26 - t*1.6)` a partir do emissor;
- uma mancha no ponteiro;
- 7 faixas com 55% de suavidade dentro de cada faixa;
- o fio oliva onde uma faixa vira a outra;
- grão de ±3,5%.

## Decisões do dono

- **O cartão não tem movimento** (04/12/2026). Fica o líquido parado.
- **O movimento fica para outros lugares** da marca. O shader A é o ponto de partida.
- **As cores são as do kit da marca do design system**, `--brand-*`, e não os hex do Wrapped.
- Talvez o EffectCraft (instalado em `/Applications/EffectCraft.app`) sirva para as peças de
  movimento da marca. As ferramentas de geração de imagem (PhotoCraft e outras) também valem.

## Decisão do cartão: F2 (04/12/2026)

O dono escolheu a **F2 · Correnteza, nova** para o cartão Well Finance. Pediu também para guardar
dois efeitos no design system, para outras peças da marca:

- a **correnteza nova (F2)**;
- a **faixa da borda original (A0)**.

Os dois viraram o átomo `BrandLiquid`:

- código em `src/components/ui/brand-liquid.tsx`;
- página no DS em `/designsystem/brand-liquid`;
- `variant="current"` é a correnteza (F2), e é o padrão;
- `variant="edge"` é a faixa da borda original (A0): duas paradas por cor, radial em `cx 320 · cy 80 ·
  r 300`;
- `seed` recebe o nome do cartão, para dois fundos não saírem iguais;
- o fundo é o token `--brand-liquid-base` (`oklch(0.16 0.06 275)`), igual nos dois temas;
- o grão e o preenchimento do pai ficam na utility `brand-liquid`, em `src/app/globals.css`.

## As opções do cartão (histórico)

Em 04/12/2026 o dono avaliou as opções em
[`docs/design/cartoes/well-finance-cartao-opcoes.html`](../cartoes/well-finance-cartao-opcoes.html),
com o botão de tema claro e escuro:

- **A · Faixas da borda**: está no app hoje, como rascunho. Refinada em 04/12/2026: cada cor tem uma
  parada só, com o fade inteiro entre elas. O índigo desce ao fundo em dois passos (a 40% do fundo em
  0,78, e o fundo em 0,92), sem a borda da última faixa.
- **A2 · Faixas da borda em ondas** (pedida em 04/12/2026): a faixa da borda feita das ondas do
  Wrapped. São cinco arcos (`radialGradient` achatado a 0,82, centro em 310·100, r 400). Refinada no mesmo dia, com cores mais suaves: cada arco tem a cor no miolo, cai ao índigo nas bordas
  e puxa a cor da vizinha do lado de fora, sem branco. O vão é sempre o mesmo escuro frio (índigo a 30%
  sobre o fundo). A
  deformação é leve (escala 30) e o borrão é de 4,5px. Uma máscara apaga o lado do texto.
- **A0 · Faixas da borda, original**: a primeira versão, guardada na página para comparar com a A.
  Tem duas paradas por cor, o índigo cortando para o fundo e o foco a 40% da altura.
- **D · Monograma derretido**: o W da marca, borrado e lido pela rampa. O `feComponentTransfer` não
  aceita `var()`: no app, ele pede a cor resolvida em tempo de execução, ou uma tabela por tema.
- **F · Correnteza, original**: faixas diagonais onduladas atravessando o cartão.
- **F2 · Correnteza, nova** (04/12/2026): os efeitos da faixa nova aplicados à F. Tem uma parada por
  cor, e o índigo se dissolve no fundo em dois passos (a 40% em 0,22). A linha do degradê desce
  (`0·55 → 317·195`), e o calor vai ao canto de baixo, à direita.

O dono descartou B (Ondas da bandeira), C (Topografia) e E (Fio neon).

## O que está no app (F2)

O cartão **Well Finance** é o rosto de todo cartão cujo nome não tem banco reconhecido:
`coresDoCartao().well`, em `src/lib/cartoes-catalogo.ts`. Ele veste
`<BrandLiquid variant="current" seed={card.name} />`.

- **A rampa usa as paradas da marca**, do frio ao quente: fundo → `--brand-indigo` → `--brand-violet`
  → `--brand-magenta` → `--brand-coral` → `--brand-amber` → `--brand-green`.
- **As faixas são diagonais** (`linearGradient` de `0·55` a `317·195`, num quadro de 317×200).
- **Um ruído parado deforma as faixas**: `feTurbulence` `0.006 0.014` com 2 oitavas,
  `feDisplacementMap` com escala 110 e um borrão de 2px. A semente vem do nome do cartão.
- **O grão é o `--brand-grain`**, em `overlay` a 40%.
- **O vidro do rosto borra só 3px nele.** Os 48px dos outros cartões apagariam as faixas.
- **O texto fica no lado escuro.** O nome e o final ficam à esquerda, sobre o índigo e o fundo. É
  uma exceção consciente à regra "arco-íris sob texto": o núcleo quente fica longe do texto.
- **A faixa da pilha e a luz** leem `c0..c3` do índigo ao coral e a luz violeta.

Código: `BrandLiquid` em `src/components/ui/brand-liquid.tsx`, montado em
`src/components/credit-cards/registered-credit-card-face.tsx`; o vidro de 3px é
`.rosto.rosto-well .rosto-vidro`, em `src/app/globals.css`.
