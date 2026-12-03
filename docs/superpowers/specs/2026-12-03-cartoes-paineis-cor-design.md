# Cartões · cor nos painéis "Todos os cartões" (2B)

Mudança pequena. Mockup aprovado: [`docs/design/cartoes/paineis-cor-opcao2.html`](../../design/cartoes/paineis-cor-opcao2.html), versão **2B**, paleta âmbar · azul · violeta.

## Intenção

A faixa "Todos os cartões" (Pagar, Limite, Gasto) é toda cinza, enquanto Assinaturas e Categorias têm um elemento de cor que dá "pop". O dono quer o mesmo pop aqui, primeiro nesta faixa; o resto da tela vem depois.

## Objetivo

- Cada painel ganha um ladrilho **vivo** de cor fixa: Pagar **âmbar**, Limite **azul**, Gasto **violeta** (paradas de `TILE_PALETTE`).
- A miniatura de barras do Gasto passa para o violeta: barras a ~35% e a barra da última fatura fechada cheia.

## Fora do escopo

- O resto da tela de Cartões (pilha, lista, detalhe).
- Luz no canto, véu, fio tingido, painel suave (versões 2C–2G recusadas).
- Cor por cartão (opção 1) e cor por estado no painel (opção 3).

## Restrições

- Tokens, nunca literal: a cor vem de `TILE_PALETTE` pelo mesmo caminho do `ColorTile` (`--tile-color` + `@utility tile-vivid`), nos dois temas.
- O `StatCardIcon` hoje só faz o tonal com `color`. Ganha **`tint`** (`"tonal"` padrão | `"vivid"`), mudança de design system coberta pela autorização permanente do dono; entra com `registry`/página de docs/teste (invariante 8).
- Contraste: a tinta do vivo é a mesma do `ColorTile` vivo, já medida por `scripts/tile-contrast.mjs`.

## Abordagens consideradas

1. **A cor dos seus cartões** (mini-cartão, aura, barra por cartão): recusada pelo dono.
2. **Uma cor fixa por painel**: escolhida, versão 2B (ladrilho vivo, sem mais nada).
3. **A cor do estado, mais forte**: recusada.

## Decisões minhas (para conferir)

- **O ladrilho do Pagar fica âmbar em todo estado.** O estado continua no ícone (calendário, relógio, alerta, tique) e na cor do texto de contexto (aviso, perigo), como hoje. Saem o `TOM_LADRILHO` e o tom variável do ladrilho. Risco: a fatura vencida perde o ladrilho vermelho; o alerta e o texto vermelho seguem.
- A cor do Gasto na miniatura sai de `tileVividColor(violeta)`, a mesma fórmula do ladrilho, como o gráfico da categoria já faz.
- O esqueleto da faixa não muda.

## Para quem constrói

- Onde mora a prop `tint` e como a página `/designsystem/stat-card` a mostra.
- O teste da faixa (os três ladrilhos com a cor certa, o ícone do Pagar ainda trocando por estado).
