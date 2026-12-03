# Cartões: o formulário de cartão com o cartão em cima (opção A)

Data: 2 de dezembro de 2026. Mockup aprovado: `docs/design/cartoes/form-cartao-opcoes.html`, opção **A**.

## Por que

O formulário atual tem estes problemas:
- Não mostra o cartão que está sendo criado.
- Pede o número inteiro (16 dígitos) para guardar só os 4 últimos.
- Junta dois rótulos seguidos, "Validade do cartão" e "Mês".
- O título do ciclo encosta no texto de baixo.
- Explica o ciclo num texto longo, dentro de um "Entenda o ciclo" fechado.

O dono quer um formulário mais intuitivo, sem o número do cartão, com o cartão em cima se montando enquanto a pessoa preenche.

## Por que o final fica

Os 4 últimos dígitos (`last_four`) continuam obrigatórios. Hoje o banco não aceita cartão sem eles (`NOT NULL` com `CHECK` de 4 dígitos). O final também é:
- o "final 3063" que aparece nas telas;
- o que o Atalho do iPhone (`_shared/captura.ts`) usa para achar o cartão;
- o que a frase do lançamento inteligente (`_shared/frase.ts`) usa para achar o cartão.

Por isso sai só o campo de 16 dígitos. A pessoa digita o **final** e escolhe a **bandeira**, que antes era descoberta pelo número.

## O desenho

O formulário é o mesmo `CreditCardFormFields`, usado nos três lugares de hoje:
- o diálogo da página Cartões;
- o `CreditCardCreateDialog` global;
- o "Editar cartão" do detalhe.

De cima para baixo:

1. **O cartão ao vivo.** `RegisteredCreditCardFace size="md"` monta o cartão com o que já foi digitado: nome, final, bandeira, validade e `is_active: true`. Ele é decorativo (`aria-hidden`, como hoje).
   - Sem nome, mostra "Nome do cartão".
   - Sem final, mostra "0000".
   - Sem validade, a validade não aparece.
2. **Grupo "O cartão"**, um `FieldSet` com legenda:
   - **Nome**, obrigatório, com o placeholder "Ex.: Nubank Roxinho".
   - **Final** e **Validade** lado a lado.
     - Final: 4 dígitos, obrigatório, só números, `inputMode="numeric"`, placeholder "4 dígitos".
     - Validade: um campo só no formato "MM/AA", em que a barra entra sozinha. É opcional, como hoje: os dois vazios ou os dois válidos. O ano de dois dígitos vira 20AA ao salvar.
   - **Bandeira**, escolha única em chips (`RadioGroup variant="chip"`): Visa, Mastercard, Elo, Amex, Hipercard e Outra.
     - Amex grava "American Express".
     - Outra grava `CREDIT_CARD_BRAND_UNIDENTIFIED`.
     - Ao criar, nenhuma bandeira vem escolhida e o campo é obrigatório.
     - Ao editar, vem escolhida a bandeira salva. Uma bandeira salva que não está nos chips (Diners, Discover) conta como "Outra" na tela, mas é regravada igual se a pessoa não mexer.
3. **Grupo "A fatura"**, um `FieldSet` com legenda:
   - "Fecha dia" e "Vence dia" lado a lado, com os mesmos `Select` de 1 a 31 de hoje.
   - Embaixo, sempre à vista quando os dois estiverem preenchidos, a frase do `CreditCardBillingFormPreview` de hoje.
   - Saem o texto longo e o "Entenda o ciclo".
4. **Limite**, opcional, com o `FormInput money` de hoje.
5. **Titular**, com o `TitularDoCartaoWireframe` de hoje, sem mudança. Ele é o wireframe do Bloco 7.

Textos dos diálogos:
- Criar: título "Novo cartão", sem descrição, botão "Adicionar cartão".
- Editar: continua "Editar cartão", com o botão "Salvar". O final e a bandeira vêm preenchidos e podem ser trocados.

## O que muda por baixo

- **Estado nos três chamadores:** `cardNumber` sai. Entram `lastFour` (4 dígitos) e `brand` (string).
- **`resolveCreditCardForSave`** passa a validar `lastFour` e `brand`, em vez de dígitos:
  - final com 4 números;
  - bandeira escolhida.

  As mensagens são em português, no padrão de hoje. O aviso de Luhn some.
- **Código sem uso:** `CreditCardBrandPreview` e as funções de número inteiro ficam sem uso. Remover o que nenhum outro arquivo usa.
- **Banco:** não muda.

## Abordagens consideradas

O mockup compara três opções com a versão de hoje:
- **A:** cartão em cima, tudo numa tela. É a escolhida.
- **B:** dois passos, o cartão e depois a fatura.
- **C:** diálogo largo, com o cartão ao lado.

## Fora do escopo

- O titular, que é o wireframe do Bloco 7.
- O defeito visual do rosto do cartão (o selo VISA com pouco contraste).
- O lançamento inteligente e o Atalho, que seguem lendo `last_four`.

## Decisões de quem escreveu

- **Bandeira obrigatória:** sem número, só a pessoa sabe qual é. "Outra" cobre o resto.
- **Chips das bandeiras:** ficam as cinco mais comuns no Brasil (Visa, Mastercard, Elo, Amex, Hipercard) e "Outra".
- **O rodapé que passa por cima do titular:** é o rodapé translúcido do design system, em que o conteúdo rola por trás de propósito. Não é defeito e não muda.

## Restrições

Valem as do design system (`AGENTS.md`):
- usar os componentes do catálogo (`FieldSet`, `FormInput`, `RadioGroup chip`, `Select`, `Dialog`);
- usar só tokens;
- não criar componente em `src/app/`.

Também valem:
- **Jornadas:** nenhuma muda. Os mesmos diálogos abrem e salvam nos mesmos lugares.
- **Testes:** atualizar os que citam "Número do cartão" e "Cadastrar".
