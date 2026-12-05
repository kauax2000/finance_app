# O menu "Cadastrar limite": ladrilho e final (design curto)

Data: 04/12/2026. Mockups: `docs/design/cartoes/limite-dropdown-opcoes.html` (opção A).

## Intenção

No painel Limite de Cartões (`PainelLimite`, `src/components/credit-cards/cartoes-paineis.tsx`), quando
nenhum cartão tem limite e dois ou mais estão sem, o botão "Cadastrar limite" abre um `DropdownMenu` que
lista só os nomes, sem título, alinhado ao começo do botão. O dono quer melhor design, layout e usabilidade:
hoje o menu não diz o que se escolhe e dois cartões do mesmo banco só se distinguem pelo nome.

## Abordagens consideradas

- **A · Ladrilho e final:** título, ladrilho na cor do cartão, nome e "final NNNN". **Escolhida pelo dono.**
- **B · Mini rosto do cartão:** a miniatura com a cor da bandeira e a seta. Não escolhida (desenho novo).
- **C · Sem menu, lista no painel:** um clique a menos, mas o painel cresce. Não escolhida.

## Design (A)

- **Título:** `DropdownMenuHeader title="Qual cartão?"`, como o "Ordenar por" de `menu-de-ordem.tsx`.
- **Linha:** `DropdownMenuItem asChild` com o `<Link>` de hoje (`creditCardDetailPath(id)?editar=1`). Dentro:
  `CartaoLadrilho size="xs"` (24, a cor pela posição na carteira; `cartoes` = todos os cartões de `lista`,
  como a grade) e o nome; `description="final NNNN"` (`card.last_four`).
- **Layout:** `DropdownMenuContent align="end"` (o botão mora na ponta direita do cabeçalho do painel) e
  `size="lg"`, para nomes longos como "Bradesco Visa Infinity" não quebrarem.
- **Um cartão só:** continua o link direto, sem menu.
- Nada muda em `src/components/ui/`; só peças que já existem.

## Fora

- O caso de um cartão, o resto do painel e a jornada (o destino é o mesmo).

## Teste

No fonte de `cartoes-paineis.tsx` (regex com `lerFonte`): o menu tem `title="Qual cartão?"`, `CartaoLadrilho`,
`last_four` na `description` e `align="end"`.
