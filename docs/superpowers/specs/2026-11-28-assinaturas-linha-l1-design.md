# Assinaturas: a linha da lista (L1 e L1c)

Data: 28/11/2026 · Tela: `/subscriptions` · Mockup aprovado:
`docs/design/assinaturas/lista-l1-opcoes.html` (L1 e L1c).

## Intenção

A linha da agenda tinha duas peças pesadas (a folhinha e o ladrilho), repetia o
cartão inteiro em toda linha e esticava até 1.083px no desktop, com o valor longe
do nome. O dono quer a linha mais leve e fácil de ler, mantendo o eixo da tela
(por próxima cobrança, em grupos, sem total no topo).

## O desenho (aprovado)

- **Desktop (≥ `md`), L1c:** cada assinatura numa linha só, em colunas
  alinhadas entre as linhas: data curta ("2 dez"), ladrilho da categoria,
  nome (com o selo "Receita"), periodicidade ("Mensal"), distância ("em 4
  dias") e valor à direita. Sem a forma de pagar (fica no detalhe).
- **Telefone (< `md`), L1:** uma peça só, o ladrilho da categoria; nome sobre
  "Mensal · ••3063" (o cartão encurtado aos quatro dígitos; sem cartão, a forma
  de pagar como hoje); à direita o valor sobre "qua, 2 dez · em 4 dias".
- A **folhinha (`DateTile`) sai da linha** nos dois. Grupos, somas, pausadas,
  atrasadas, receita, toque/menu da linha, detalhe, filtro e Ordenar não mudam.
- Tons de hoje: distância "perto" (≤ 4 dias) em `text-warning-muted-foreground`,
  "atrasada" em `text-destructive`; pausada esmaecida e sem distância.

## Abordagens

1. **Uma árvore só, colunas por classe responsiva (escolhida).** A linha monta
   as peças uma vez; abaixo de `md` as colunas extras (data, periodicidade)
   somem e a legenda/data do telefone aparecem. Segue a regra do AGENTS de uma
   árvore só.
2. Duas linhas diferentes trocadas por `useIsMobile`. Descartada: duas árvores
   e o AGENTS proíbe trocar componente por `isMobile`.
3. `DataTable` no desktop. Descartada: já recusada na reconstrução (cara de
   tabela, seleção, colunas).

## Decisões minhas (o dono pode corrigir)

- A lista segue na largura da tela no desktop: as colunas usam o espaço.
- As colunas têm largura fixa na escala do Tailwind (sem px arbitrário) para
  alinhar entre linhas e entre grupos.
- O ladrilho é o `ColorTile` no degrau mais próximo dos 28px do mockup que a
  escala tem; aparece também no telefone (hoje some lá).
- O esqueleto da página troca a folhinha pelo ladrilho.

## Fora

Mudança de jornada (nenhum caminho muda), detalhe, formulário, mockups antigos.
