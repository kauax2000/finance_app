# O final do cartão: dizer por que pedimos (design curto)

Data: 04/12/2026. Mockups: `docs/design/cartoes/final-explicacao-opcoes.html` (opção C).

## Intenção

No Novo cartão, o campo **Final** pede 4 dígitos do cartão. Quem não sabe para que servem
pode desconfiar de que o app coleta o número do cartão. Uma frase curta explica o motivo no
momento da dúvida.

## O que o final faz de verdade

- Separa os cartões: aparece como "•••• 1234" no lançamento, nas faturas e na busca. Isso
  distingue dois cartões do mesmo banco.
- No **Lançar pelo iPhone**, acha o cartão certo pela notificação do Apple Pay
  (`supabase/functions/_shared/frase.ts`).
- O banco aceita só 4 dígitos (`credit_cards_last_four_digits`). O número inteiro nunca é
  pedido.

## Abordagens consideradas

- **A · Nota fixa com cadeado:** sempre à vista. O dono não escolheu.
- **B · Aviso em cápsula:** forte demais ao lado do cartão.
- **C · Aparece ao focar o Final:** escolhida pelo dono. O formulário fica limpo, e a frase
  chega quando a pessoa vai digitar.
- **D · ⓘ no rótulo:** quem desconfia raramente toca no ⓘ.

## Design (C)

- **Onde:** em `CreditCardFormFields` (`src/components/credit-cards/credit-card-form-fields.tsx`),
  logo abaixo da linha Final/Validade, na largura inteira. O mesmo componente serve o Novo
  cartão e a edição na tela do cartão; a nota vale nos dois.
- **Texto:** "Só os 4 últimos dígitos, nunca o número inteiro. Eles separam este cartão dos
  outros nas listas e acham a compra certa quando você lança pelo iPhone."
- **Forma:** o ícone `LockClosedIcon` (`@heroicons/react/16/solid`) à esquerda, na tinta
  apagada, e o texto em `Caption`, sem caixa nem fundo.
- **Quando aparece:**
  - surge no primeiro foco do campo Final;
  - depois disso **fica**, até o diálogo fechar (decisão minha: sumir no blur faria o
    formulário pular a cada troca de campo);
  - com o Final já preenchido ao abrir (edição), não aparece até o foco.
- **Movimento:** a frase sobe com o gesto de divulgação do sistema (`disclosure-reveal`). O
  diálogo já anima a própria altura (`useAlturaAnimada`). Com movimento reduzido, aparece na
  hora.
- **Acessibilidade:** a frase entra no `aria-describedby` do campo Final. Antes do foco ela
  fica no DOM só para o leitor de tela (`sr-only`), e quem usa leitor a ouve ao chegar no
  campo.

## Fora

- O realce do "•• 0000" no cartão ao focar o campo (estava nas mockups). Fica fora por
  YAGNI; pode entrar depois.
- Nenhum componente ou token novo no design system.

## Teste

O teste de `credit-card-form-fields` deve conferir quatro coisas:

- antes do foco, a frase existe só para o leitor de tela (`sr-only`);
- ela aparece no foco;
- ela continua na tela depois do blur;
- o campo Final aponta para ela por `aria-describedby`.
