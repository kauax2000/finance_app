# Assinaturas: o cartão mostra que tem opções, como em Categorias

Data: 29/11/2026 · Referência: `src/components/categories/expense-category-card.tsx`.

## Intenção

O cartão da assinatura é um botão inteiro: no cursor quase nada muda, e as opções (Editar,
Pausar/Reativar, Excluir) só aparecem no clique direito, que ninguém adivinha. O dono quer o
mesmo jeito do cartão de categoria, que deixa claro que dá para abrir o cartão e as opções.

## O desenho (copiado do cartão de categoria)

- **No cursor**, o cartão inteiro reage: borda `hover:border-foreground/20` e fundo
  `hover:bg-muted/40` (com o par `md:active:` do toque), e uma **seta** (`ChevronRightIcon`)
  aparece ao lado do nome, deslizando 2px — "abre".
- **O ⋯ (`EllipsisVerticalIcon`, `Button tertiary icon-md`) no canto de cima**, dentro do
  `CardAction`: escondido no cursor até passar sobre o cartão ou focar nele (e enquanto o menu
  está aberto); **sempre à vista no toque** (`pointer-coarse:opacity-100`). Abre um
  `DropdownMenu` com Editar, Pausar/Reativar e Excluir (o mesmo do clique direito). Nome
  acessível: "Opções da assinatura <nome>".
- **A estrutura muda para caber o ⋯**: o cartão deixa de ser um botão inteiro (não se põe
  botão dentro de botão). Vira `Card` + `CardHeader` (ladrilho como `media`, nome no
  `CardTitle`) + `CardAction` com o ⋯ + `CardContent` com o valor e o pé. Quem abre o detalhe
  é o **`CardLink`** (o "link esticado" do sistema, que cobre o cartão) sobre um
  `<button type="button">` no nome — tocar em qualquer lugar do cartão abre, como hoje.
- **Clique direito** continua abrindo o mesmo menu; no telefone o menu de contexto fica
  desligado, como em Categorias (o ⋯ já está à vista).

## Abordagens

- **Copiar o cartão de categoria (escolhida):** é o pedido e o padrão já aprovado no app.
- Só realçar o cartão no cursor, sem o ⋯: não mostra que há opções.

## Decisões minhas (o dono pode corrigir)

- O ladrilho, o valor e o pé ficam como estão; só a moldura, o nome com a seta e o ⋯ mudam.
- O menu do ⋯ e o do clique direito saem de uma mesma lista de ações, para não divergirem.

## Fora

A lista em grupos (Próxima cobrança), o detalhe, o banco.
