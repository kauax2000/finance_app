# O cartão sem compras: primeiros passos (design curto)

Data: 04/12/2026. Mockups: `docs/design/cartoes/cartao-vazio-opcoes.html` (opção B).

## Intenção

Na grade de Cartões do desktop (`CartaoDaGrade`, `src/components/credit-cards/cartao-da-grade.tsx`),
um cartão recém-cadastrado mostra o rosto, uma barra de limite vazia e "Nada em aberto". A barra não
mede nada, e nada diz o que fazer. O dono quer que esse cartão **leve a pessoa a lançar a primeira compra
e a cadastrar o limite**.

## Abordagens consideradas

- **A · Dois botões no pé:** "Lançar compra" e "Cadastrar limite". Não escolhida.
- **B · Primeiros passos:** uma lista curta de dois passos, cada linha clicável, com o feito riscado.
  **Escolhida pelo dono.**
- **C · Barra tracejada com links:** a mais discreta, e a que menos convida. Não escolhida.

## Design (B)

- **Quando aparece:** só no cartão **sem compra nenhuma**: nenhuma transação do cartão no que a lista
  carrega e nenhuma compra parcelada ativa nele. A primeira compra tira a lista, e volta a ficha de
  sempre (a `LimitBar`). **Escolha minha:** com compras e sem limite, a lista não volta; a ficha já diz
  "sem limite cadastrado". Assim, um cartão antigo sem limite nunca fica com um checklist para sempre.
- **O dado:** `CartaoDaLista` ganha `semCompras: boolean`, calculado em `montarCartoesDaLista`
  (`src/lib/credit-cards/lista.ts`).
- **A lista:** no lugar da ficha, uma caixa com fio (`rounded-row-lg`), duas linhas separadas por fio, nesta ordem:
  1. **Lançar a primeira compra.** Embaixo: "Para a fatura começar a contar". Abre o lançamento
     (`openTransactionCreate`) já em despesa, no crédito e **com este cartão escolhido**.
  2. **Cadastrar o limite.** Embaixo: "Para ver quanto ainda dá para gastar". Leva ao detalhe com
     `?editar=1`, que já abre o Editar cartão.
     Com limite, a linha fica feita: um tique num círculo cheio e o texto riscado em `text-muted-foreground`,
     sem a frase, sem a seta e sem ação.
  - O passo pendente tem um círculo tracejado à esquerda e `ChevronRightIcon` à direita. A linha
    clicável realça no cursor e no toque (a tinta dos menus, `bg-foreground/9`).
- **O cartão continua sendo o link do detalhe.** Com botões dentro, ele passa a ser `Card` + `CardLink`
  (o link esticado), e os passos ficam por cima (`z-10`), como já faz o design system.
- **O lançamento com cartão escolhido:** `openTransactionCreate(mode, { cartaoId })`. O formulário
  abre em despesa, com a forma `credit_card` e o `paymentCreditCardId` dado, e isso entra na fotografia
  inicial: só abrir não deixa o formulário "sujo".
- **O convidado** (`somenteLeitura`) não vê a lista: ele não lança no cartão nem edita o limite.
- **Nome acessível:** o link do cartão continua com o `nomeDoLink`; no cartão sem compras ele diz
  "Nenhuma compra ainda" no lugar do estado.

## Fora

- A pilha do telefone (`CardStack`) e o detalhe do cartão. Ficam como estão.
- Nenhum componente novo no design system: a lista é composta de `Item`/`ItemGroup` se couber,
  ou marcação local no arquivo da grade.

## Teste

- `montarCartoesDaLista` marca `semCompras` como `true` sem transações nem parcelas no cartão e como `false` com uma
  das duas.
- A grade mostra os dois passos com `semCompras`, com o limite feito quando `limite` existe, e mostra a ficha de
  sempre sem `semCompras`; o convidado nunca vê a lista.
- `openTransactionCreate` com `cartaoId` abre o formulário no crédito com aquele cartão, sem sujar.
