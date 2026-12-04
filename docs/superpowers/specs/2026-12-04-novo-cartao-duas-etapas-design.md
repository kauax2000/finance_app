# Cartões · o "Novo cartão" em duas etapas (B)

Mudança pequena. Mockup aprovado:
[`docs/design/cartoes/novo-cartao-etapas-opcoes.html`](../../design/cartoes/novo-cartao-etapas-opcoes.html), opção **B**.

## Intenção

Hoje o diálogo "Novo cartão" é um formulário só: o cartão grande no topo e mais nove campos embaixo. O
corpo rola, e o diálogo fica alto demais. O dono quer o cadastro em duas etapas, com um design melhor.

## Objetivo

- **Etapa 1 · O cartão.** O cartão grande de hoje (`RegisteredCreditCardFace size="md"`) se monta
  enquanto a pessoa digita. Abaixo dele ficam Nome, Final, Validade e Bandeira. O título é "Novo cartão".
  O rodapé tem "Cancelar" e "Continuar".
- **Etapa 2 · A fatura.** Esta etapa não mostra o cartão.
  - O título é "Fatura do {nome}".
  - Os campos são "Fecha dia" e "Vence dia", a frase da próxima fatura, Limite e Titular. O Titular só
    aparece para o dono, como hoje.
  - O rodapé tem "Voltar" à esquerda (`DialogFooter start`), e "Cancelar" e "Adicionar cartão" à direita.
    Os três pesos saem do `TresAcoesContext`.
- Os dois pontos (`DialogSteps variant="dots"`, rótulos "O cartão" e "A fatura") ficam abaixo do título.
- **"Continuar" valida a etapa 1 antes de avançar:**
  - o nome é obrigatório;
  - o final passa por `resolveCreditCardForSave`;
  - a validade passa por `parseExpiryFields`.

  O erro aparece como hoje (toast com o mesmo `id`). O Enter na etapa 1 também continua.
- **"Voltar" não perde nada.** O estado mora no diálogo. Abrir o diálogo de novo volta à etapa 1 com os
  campos limpos.

## Fora do escopo

- O "Editar cartão" (detalhe do cartão) continua num formulário só, com o cartão grande. Quem edita quer
  ver tudo de uma vez.
- Os campos, os textos, a validação final e a gravação não mudam.

## Abordagens consideradas

1. **A**: o cartão médio ao lado dos pontos, e uma linha de resumo na etapa 2.
2. **B** (escolhida pelo dono): o cartão grande só na etapa 1, e a etapa 2 sem cartão.
3. **C**: nenhum cartão durante o preenchimento; ele aparece pequeno no fim, como confirmação.

## Restrições

- `CreditCardFormFields` se divide em duas peças, para as etapas montarem cada uma a sua:
  - `CreditCardCardFields`: o rosto, o nome, o final, a validade e a bandeira;
  - `CreditCardBillingFields`: os dias, a prévia, o limite e o titular.

  `CreditCardFormFields` continua existindo e compõe as duas, para o "Editar cartão" não mudar.
- Um formulário só (`CustomForm`), com um `FormSubmit` cujo rótulo muda conforme a etapa: "Continuar" ou
  "Adicionar cartão". Na etapa 1 o `onSubmit` valida e avança; na etapa 2, grava. Os campos de uma etapa
  não ficam montados na outra, então o `required` nativo só vale para o que está à vista.
- Sem componente novo no design system, e tokens apenas. Não tocar nos arquivos WIP do dono.
- Mudança de jornada (passo novo num fluxo): atualizar `docs/JORNADAS.md` §6 (o nó do cadastro) e o
  Atlas (`docs/atlas/template.html`, `build.py`, republicar).

## Decisões minhas (para conferir)

- **Um diálogo só.** A página Cartões tem a própria cópia do diálogo "Novo cartão" (`page-client.tsx`),
  quase igual ao `CreditCardCreateDialog` do "+ Adicionar". A página passa a usar o
  `CreditCardCreateDialog`, e as duas etapas moram num lugar só. O `?new=1`, o estado vazio e o cartão
  tracejado continuam abrindo o mesmo cadastro. Hoje a página invalida `credit_cards`,
  `credit_card_expense_rows` e `installment_plans` depois de criar; o diálogo ganha um `onCreated`
  opcional, e a página continua fazendo essa invalidação por ele.
- **A altura fica fixa entre as etapas.** O `DialogSteps` fixa a altura em `min(90dvh, 36rem)`, como no
  Importar. Assim o diálogo não pula ao trocar de etapa, e a etapa 2 fica com espaço sobrando embaixo.
- **O foco ao trocar de etapa** vai ao primeiro campo da etapa nova: Nome na etapa 1, Fecha dia na etapa 2.
