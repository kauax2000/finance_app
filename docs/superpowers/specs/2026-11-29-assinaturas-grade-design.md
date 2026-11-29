# Assinaturas: a grade de cartões (C)

Data: 29/11/2026 · Mockup: `docs/design/assinaturas/lista-criacao-opcoes.html` (C, a original).

## Intenção

Com a lista na ordem de criação, a data na primeira coluna sugere uma ordem que não existe,
e a linha larga deixa um vão grande. O dono escolheu a grade de cartões: na ordem de
criação cada assinatura fica sempre no mesmo lugar, como os apps na tela inicial.

## O desenho

- **Quando vale:** nas ordens que não agrupam — **criação** (o padrão), **nome** e
  **valor**. Com **próxima cobrança** a tela segue com os grupos e as linhas de hoje.
- **O cartão** (um por assinatura):
  - em cima, o ladrilho da categoria (`ColorTile` 32) e o nome (corta com "…"), com o selo
    "Receita" quando for receita;
  - no meio, o valor grande (`MoneyDisplay`, receita em `income`) com o sufixo da
    periodicidade em cinza (`sufixoDaPeriodicidade`: "/mês", "/bimestre"…);
  - no pé, a data curta à esquerda ("2 dez") e a distância à direita ("em 3 dias"), com os
    tons de hoje: perto (até 4 dias, e "hoje") em âmbar, atrasada em vermelho;
  - pausada: esmaecida (como o `Item inactive` de hoje), sem distância, com "Pausada" no pé;
    as pausadas vêm no fim, como hoje.
- **Ação:** tocar no cartão abre o detalhe (`?sub=`), como a linha; clique direito / toque
  longo abrem o mesmo menu (Editar, Pausar/Reativar, Excluir).
- **Colunas:** três do `lg` para cima, duas do `md`, uma no telefone (como no mockup).
- **Esqueleto:** o da página acompanha a grade quando a ordem é de grade.

## Abordagens

- **Grade de cartões (escolhida).**
- A (linha com o nome primeiro) e B (A com selo): mais próximas da lista de hoje; não
  escolhidas.
- C1–C4 (variações da grade): não escolhidas; a C original é a base.

## Decisões minhas (o dono pode corrigir)

- A grade só vale nas ordens planas; a próxima cobrança mantém os grupos em linhas, porque
  ali a data na frente faz sentido.
- O cartão é o `Card` do DS (`interactive`, o mesmo raio e fio de hoje), com o conteúdo como
  botão (`asChild`), sem peça nova em `ui/`.
- Uma coluna no telefone, como o mockup disse; se ficar longo demais, duas colunas é a saída.

## Fora

Banco, detalhe, formulário, Ordenar, filtro de tipo.
