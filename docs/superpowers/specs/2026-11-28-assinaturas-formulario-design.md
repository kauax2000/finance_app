# Assinaturas: o formulário (opção A, "peças do lançamento")

Data: 28/11/2026 · Mockup aprovado: `docs/design/assinaturas/formulario-opcoes.html` (A).

## Intenção

O formulário de assinatura (Nova assinatura e o editar do detalhe) começava por uma
dúvida, tinha dois parágrafos de ajuda e quatro selects. O dono quer o formulário
mais limpo e rápido de preencher, com as mesmas peças do formulário de lançamento.

## O desenho

- **Cabeçalho:** título e o seletor Despesa/Receita (já no cabeçalho fixo). Sai a
  descrição "Serviços e cobranças recorrentes (streaming, software, etc.)."
- **Corpo, nesta ordem:**
  1. **Nome** (como hoje).
  2. **Valor** (como hoje, largura toda).
  3. **Repete:** as 4 periodicidades em fichas (`FormRadioGroup variant="chip"`,
     grade de 4), no lugar do select. Escolha obrigatória, sem desmarcar.
  4. **Próxima cobrança:** o `DatePicker` de hoje, com uma linha de ajuda curta:
     despesa "A cobrança entra sozinha neste dia, e repete a partir dele."; receita
     "Entra sozinha neste dia, como o salário." (substitui o aviso de receita).
  5. **Categoria** (opcional): o seletor de hoje, com o ladrilho da categoria
     (`ColorTile`, como no lançamento) no lugar do ponto de cor pintado à mão.
  6. **Como é cobrada** (opcional): as fichas 3×2 do lançamento
     (`paymentMethodChipOptions`, desmarcáveis); em receita sem "Crédito". Sai o
     parágrafo de ajuda.
  7. **Cartão:** só com Crédito, o seletor com a bandeira e os 4 dígitos do
     lançamento (`CreditCardRows`), no lugar do select. Sem cartões, o vazio de hoje.
  8. **Observações:** recolhida em "Adicionar observação"; aberta quando já há texto.
  9. No fim, a frase "Paga por boleto ou Pix todo mês? Cadastre como conta a pagar."
     com o link para `/bills?new=1` (o mesmo destino do "Conta ou assinatura?", que sai).
- Vale nas duas superfícies (diálogo/gaveta e o editar da folha de detalhe).

## Abordagens

- **A (escolhida):** as peças do lançamento. Tudo já existe no DS.
- B: A com a prévia da linha no topo. Recusada nesta rodada.
- C: valor em destaque e frase com pílulas. Recusada (peça nova fora do DS).

## Decisões minhas (o dono pode corrigir)

- Rótulos "Repete" e "Como é cobrada" (do mockup aprovado).
- `CreditCardRows` sai de `transaction-form-fields.tsx` para ser exportado e usado
  pelos dois formulários, sem cópia.
- O que se salva não muda: mesmos campos, mesmos valores e o mesmo payload.

## Fora

Lista, detalhe, regras de salvar, banco. O caminho para "Nova conta a pagar" muda só
de lugar no formulário (JORNADAS §8 e o Atlas ganham a frase nova).
