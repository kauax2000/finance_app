# Assinaturas: o rodapé de "Últimas cobranças" vira a linha que leva às cobranças

Data: 29/11/2026 · Mockup: `docs/design/assinaturas/rodape-ultimas-cobrancas.html` (opção C).
Código: `src/components/subscriptions/subscription-detail-body.tsx`.

## Intenção

Hoje o rodapé diz "Já pago · 7 cobranças R$ 468,30" sob um gráfico de 6 barras, sem dizer de
quando. O número não bate com as barras, e o link "Ver em Transações" mora longe, no título.
O dono escolheu juntar as duas coisas: o rodapé conta o total com o período e é a porta para
as cobranças.

## O desenho

- O `CardFooter` sai. No lugar, uma linha `Item variant="flush" interactive asChild` com um
  `Link` para `/transactions?sub=<id>` (o mesmo destino de hoje), alvo de 48 no toque, com o
  `ItemChevron` no fim. Segue o padrão da `Linha` de Detalhes no mesmo arquivo.
- Duas linhas à esquerda, par de identidade (sem `gap`):
  - "Já pago · 7 cobranças" (receita: "Já recebido"; 1 → "cobrança").
  - "desde maio de 2026", em `text-muted-foreground`, com o mês da cobrança mais antiga
    (`formatTransactionMonthYearPtBr`).
- À direita, o `MoneyDisplay` em `font-semibold`, antes do ›.
- O `PageSectionLink` "Ver em Transações" sai do cabeçalho da seção: uma porta só.
- Sem pagamento, a linha some como o rodapé de hoje, e a seção fica sem link (como hoje
  quando não há cobranças: o estado vazio não leva a Transações).

## Abordagens

| Opção | O que era | Por que ficou de fora |
| --- | --- | --- |
| A | Total desde o início + custo por ano | Dois números disputam; mais alto |
| B | Total grande em destaque | Folha mais longa, sem ganho de navegação |
| C | Linha tocável com o período | **Escolhida** |
| D | Pago no ano com régua de 12 meses | Perde o total de sempre |

## Decisões minhas (o dono pode corrigir)

- O período sai da cobrança mais antiga carregada, não do `start_date`: é o que o total soma.
- O "desde" fica minúsculo e sem ponto, como legenda.

## Jornada

O destino não muda, só a porta: o "Ver em Transações" do título vira a linha do rodapé.
`docs/JORNADAS.md` §8 e o Atlas trocam o nome do gatilho.

## Fora

O gráfico, a frase de falta e mudança de preço, o banco.
