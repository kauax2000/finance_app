# O cartão no seletor: ícone com cor própria (I1)

Data: 28/11/2026 · Mockup: `docs/design/assinaturas/cartao-opcoes.html` (seção "Com ícone", I1).

## Intenção

No seletor de cartão (formulário de lançamento e de assinatura), a bandeira era uma
plaquinha branca que acendia no tema escuro e não distinguia um cartão do outro. O dono
escolheu a I1 — o ícone de cartão no ladrilho de 32 — com uma cor diferente para cada
cartão, para reconhecer o cartão de relance.

## O desenho

- **Peça:** o `ColorTile` (`tint="vivid"`) com o ícone `CreditCardIcon` do Heroicons,
  `size="md"` (32) nas linhas da lista e `size="xs"` (24) no gatilho do campo. Sai o
  `CreditCardBrandChip` dessas duas posições.
- **Cor:** da paleta da marca (`TILE_PALETTE`, as oito cores), pela **ordem de cadastro**
  dos cartões da carteira (`created_at`, ativos e inativos): o 1º cartão pega a 1ª cor,
  o 2º a 2ª, e assim por diante. Até oito cartões, nenhuma cor se repete; do nono em
  diante a paleta recomeça.
- **Texto da linha:** nome do cartão em cima; embaixo, a bandeira por escrito, os quatro
  dígitos e o que a linha já mostra hoje (ex.: "Visa · •••• 3063 · fecha dia 26").
  Sem bandeira cadastrada, fica só "•••• 3063 …".
- **Onde vale:** o seletor de cartão dos dois formulários (gatilho e linhas da lista,
  `CreditCardRows`) e o centro do "Como foi pago" da análise do mês quando tudo foi num
  cartão só (hoje a plaquinha).

## Abordagens

- **Cor pela ordem de cadastro (escolhida):** garante cores diferentes até oito cartões,
  sem banco novo. Custo: apagar um cartão antigo desloca a cor dos seguintes.
- Cor por hash do id: estável para sempre, mas dois cartões podem cair na mesma cor.
- Cor escolhida pela pessoa (coluna nova em `credit_cards`): o melhor a longo prazo, mas
  pede migração em produção e um campo novo no cadastro do cartão. Fica para depois.

## Decisões minhas (o dono pode corrigir)

- A ordem conta também os cartões inativos, para a cor de um cartão não mudar quando
  outro é desativado.
- A tela Cartões e as faturas do Painel seguem com o cartão de vidro; só o seletor e o
  "Como foi pago" mudam.
- Uma função pura `corDoCartao(cartaoId, cartoes)` em `src/lib/` decide a cor, para as
  três telas pintarem igual.

## Fora

Banco, tela Cartões, Painel, o cadastro do cartão.
