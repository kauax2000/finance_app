# Assinaturas: "Detalhes" vira a ficha completa, com contexto em cada linha

Data: 30/11/2026 · Mockup: `docs/design/assinaturas/detalhes-da-assinatura.html` (opção E).
Código: `src/components/subscriptions/subscription-detail-body.tsx`.

## Intenção

Hoje "Detalhes" repete o que os chips do topo já dizem (cartão e categoria), some quando a
assinatura não tem categoria, cartão nem observação, e não deixa escrever a observação pela
folha. O dono escolheu a opção E: todos os campos da assinatura, sempre, no desenho de linha
com contexto (ladrilho, valor em cima, o que ele significa embaixo). A pergunta que a seção
responde passa a ser "quanto essa assinatura pesa no meu mês".

## O desenho

- Os chips do topo (forma de pagamento e categoria) saem. A informação mora só em Detalhes.
- A seção "Detalhes" aparece sempre, num `Card padding="none"` com `ItemGroup
  variant="divided"`, como hoje. Cada linha é um `Item` com `ItemMedia` (ladrilho de 36),
  título e descrição; as que levam a algum lugar são `Item interactive asChild` com `Link` e
  `ItemChevron`, no padrão da linha "Já pago" do mesmo arquivo.
- As linhas, nesta ordem:
  1. **Frequência** (não clicável): título "Mensal, todo dia 2" (`textoDaPeriodicidade`),
     descrição "Começou em junho de 2026" (`formatTransactionMonthYearPtBr(start_date)`).
     Ladrilho neutro com o ícone de repetição.
  2. **Pagamento**:
     - no cartão: título "Bradesco Visa Infinity •• 3063", descrição
       "Crédito · Fatura atual · Fecha dia 3 · R$ 1.840,22"; leva ao detalhe do cartão.
     - cartão que sumiu: título "Cartão não encontrado", descrição "Crédito"; leva a
       `creditCardsHref`, como hoje.
     - fora do cartão: título a forma ("Pix Automático"), descrição "Forma de pagamento"
       (receita: "Recebe por"); não clicável. Ladrilho neutro com o ícone da forma.
  3. **Categoria**:
     - com categoria: o ladrilho da categoria, o nome, e a descrição com o gasto do mês
       corrente: "R$ 412,00 de R$ 600,00" com limite, "R$ 412,00 no mês" sem limite, "R$ 1.800
       recebido no mês" na receita. Com limite (só despesa), um `Progress size="sm"` com os
       cortes de orçamento (`lib/budget-bands`) embaixo. Leva ao detalhe da categoria, como hoje.
     - sem categoria: ladrilho tracejado com "+", "Adicionar categoria" em
       `text-muted-foreground`; abre o Editar (`onEditar`).
  4. **Observação**:
     - com nota: ladrilho neutro com o lápis, "Observação" pequeno em cima e o texto
       (`whitespace-pre-wrap`) embaixo; não clicável.
     - sem nota: ladrilho tracejado, "Adicionar observação"; abre o Editar.
- Enquanto o gasto da categoria ou a fatura carregam, a descrição mostra um `Skeleton` de
  texto; com erro, a descrição cai no que não depende do dado ("Crédito", sem fatura;
  categoria sem o gasto), sem mensagem de erro.

## Abordagens

| Opção | O que era | Por que ficou de fora |
| --- | --- | --- |
| A | Chips viram links, Detalhes sai | Só encurta; não acrescenta nada |
| B | Linhas com contexto | Esconde frequência e início; sem categoria a linha some |
| C | Dois cartões lado a lado | Chips saem, mas sem contexto nem campos vazios |
| D | Ficha completa em rótulo · valor | Todos os campos, mas sem dizer quanto pesa |
| E | D no desenho da B | **Escolhida** |

## Decisões minhas (o dono pode corrigir)

- A legenda "Mensal, todo dia 2 · desde junho de 2026" sai do topo: a linha Frequência a
  diz, e o topo fica ladrilho, nome e valor.
- O gasto da categoria é o do mês corrente (o mês de `hojeYmd`), com a mesma regra de
  atribuição da tela da categoria (despesa no cartão conta no mês da fatura). Reusar o que
  a tela da categoria já calcula, não escrever outra conta.
- A fatura é a aberta do cartão hoje, com o total e o dia de fechamento como a tela
  Cartões mostra. Reusar a conta de lá.
- Sem limite, não há barra (uma barra sem teto não diz nada).
- O ladrilho tracejado e o neutro saem do `ColorTile`/`ItemMedia` que já existem; se faltar
  a variante tracejada, ela entra no design system (autorização permanente), com registro.

## Jornada

Muda: "Adicionar categoria" e "Adicionar observação" abrem o Editar da assinatura a partir
de Detalhes. Os destinos de categoria e cartão não mudam. `docs/JORNADAS.md` §8 e o Atlas
ganham as duas portas novas para o Editar.

## Fora

O gráfico e a linha "Já pago", a próxima cobrança, o Editar em si, o banco.
