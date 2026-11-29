# Assinaturas: Frequência volta às fichas

Data: 28/11/2026 · Pedido do dono: "volte para o padrão de botões, como a parte de cobrança".

## Intenção

A Frequência virou um select ao lado da data (F3). O dono quer as fichas de volta, no
mesmo padrão de "Como é cobrada", para o formulário ter um jeito só de escolher opções.

## O desenho

- **Frequência:** `FormRadioGroup variant="chip"`, como "Como é cobrada" (mesmas classes
  de fichas, escolha obrigatória, sem desmarcar), com `subscriptionBillingChoices` (Mensal,
  Bimestral, Trimestral, Semestral, Anual). Cinco colunas do `sm` para cima (cabem: 74px
  cada, medido antes); no telefone, três colunas (3 + 2).
- **Próxima cobrança:** volta à largura toda, embaixo da Frequência, com a data por
  extenso (`displayStyle="relative"`: "Hoje · 28 de novembro de 2026"), já que não divide
  mais a linha.
- **A frase das próximas datas fica**, logo abaixo da data ("Cobra todo dia 28: 28 nov ·
  28 dez · 28 jan").
- Sai o `FieldRow` e o `Select` da Frequência.

## Abordagens

- **Fichas na largura toda, data embaixo (escolhida):** o padrão de "Como é cobrada", sem
  cortar a data.
- Fichas e data na mesma linha: as cinco fichas não cabem em meia largura.

## Decisões minhas (o dono pode corrigir)

- A data volta ao formato por extenso, porque ganhou a largura toda.

## Fora

Banco, regras de salvar, a frase, as formas de cobrança, o cartão.
