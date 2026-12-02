# Cartões — os três painéis compactos (opção 1)

Data: 2 de dezembro de 2026. Muda só os três painéis do topo da lista (`CartoesPaineis`, em `src/components/credit-cards/cartoes-paineis.tsx`). Continua o design de `2026-12-02-cartoes-lista-v3-design.md`.

Mockup aprovado: `docs/design/cartoes/paineis-compactos.html`, opção **1 · Ação no cabeçalho**.

## Por que

Os painéis medem 286px de altura no desktop: o número fica no topo, o botão no pé e um vão no meio. O dono pediu que fiquem mais compactos. A opção 1 leva a cerca de 148px sem mudar o que cada painel diz.

## O desenho

Cada painel tem três linhas e nenhum vão:

1. **Cabeçalho:** o ladrilho e o título à esquerda (como hoje), a ação à direita, em `size="sm"`.
2. **O número**, em `MoneyDisplay` 24px (o tom de perigo do Pagar continua).
3. **Uma linha de contexto.**

- **Pagar:** a ação é **"Já paguei"** (`primary`, `sm`), com o nome acessível completo ("Já paguei a fatura de setembro"). O contexto é "3 faturas · a mais antiga venceu 10/10" e, com 2 ou mais faturas, termina com o link **"ver todas"** (`/bills?modo=pendentes`), que sai do cabeçalho. Sem fatura: sem ação, contexto "Nada para pagar".
- **Limite:** a ação é **"Cadastrar limite"** (`secondary`, `sm`, as mesmas regras de hoje: link com `?editar=1` para um cartão, menu com os nomes para vários). Com limite cadastrado, a barra do limite fica sob o contexto (é a única linha a mais).
- **Gasto:** sem ação. O número e a linha da comparação à esquerda; a miniatura dos 8 meses à direita, do lado do número, baixa (cerca de 32px), sem os nomes dos meses à vista (continuam no nome acessível do gráfico).
- A altura de cada painel é a do próprio conteúdo: sai o `h-full` com a ação empurrada para o pé. Na grade de três colunas, os painéis ficam alinhados pelo topo.

## O telefone

O carrossel continua; cada painel fica com a altura do conteúdo (os itens alinham pelo topo, sem esticar até o mais alto).

## Abordagens consideradas

Mockups em `docs/design/cartoes/paineis-compactos.html`: **1 · ação no cabeçalho** (148px, escolhida); 2 · uma faixa só em três colunas (112px, o Pagar perdia peso e as ações viravam links); 3 · Pagar em destaque com Limite e Gasto estreitos (128px, melhor só enquanto há fatura vencida).

## Decisões de quem escreveu

Marcadas como decisão minha; o dono pode corrigir.

- **O botão do Pagar diz só "Já paguei"**, e não "Já paguei a de setembro": no cabeçalho, ao lado do título, o texto longo não cabe num painel de três colunas (cerca de 190px a 800px de janela). O mês fica no nome acessível, e a linha de contexto já diz qual fatura venceu.
- A miniatura do Gasto perde os nomes dos meses à vista, para caber ao lado do número.

## Restrições

As do design system (`AGENTS.md`): tokens, Heroicons pelo tamanho, alvo de toque de 44px (o `sm` alcança 44 no toque pelo próprio `Button`), nada de componente em `src/app/`. Sem mudança de jornada (as ações levam aos mesmos lugares).
