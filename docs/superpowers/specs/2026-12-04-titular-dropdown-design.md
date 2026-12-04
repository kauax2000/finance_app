# O dropdown do Titular: avatar e respiro (design curto)

Data: 04/12/2026. Mockups: `docs/design/cartoes/titular-dropdown-opcoes.html` (opção C).

## Intenção

No Novo cartão e na edição do cartão, o campo **Titular**
(`src/components/credit-cards/titular-do-cartao-field.tsx`) é um `Select` só de texto:
"Cartão da casa (sem titular)" e o nome de cada adulto. O dono achou o visual pobre: faltam
avatar e espaçamento. O que cada escolha faz com a fatura não é o problema.

## Abordagens consideradas

- **A · Avatar e respiro:** avatar em cada linha, casa com ícone. Recomendada; o dono não escolheu.
- **B · A + uma linha de explicação:** cada linha mais alta (52). Não escolhida.
- **C · Casa separada das pessoas:** o A, com a casa no topo, um fio e as pessoas num grupo
  "Pessoas". **Escolhida pelo dono.**

## Design (C)

- **Casa:** primeira opção, rótulo "Cartão da casa" ("(sem titular)" sai). À esquerda, um círculo de
  24px em `bg-muted` com o `HomeIcon` (`@heroicons/react/16/solid`, `size-3.5`, `text-muted-foreground`).
  O valor continua o sentinela `casa`.
- **Fio:** `SelectSeparator` logo depois da casa.
- **Pessoas:** `SelectGroup` com `SelectLabel` "Pessoas". Cada adulto é um `SelectItem` com
  `Avatar size="xs"` (24): `AvatarImage` com o `avatar_url` do diretório e `AvatarFallback` com
  `getInitials(nome)` no tom de `identityToneFor(avatar_color, user_id)`, como em `pessoas-secao.tsx`.
  A linha "(fora da carteira)" entra no mesmo grupo, com avatar.
- **Campo fechado:** mostra o avatar (ou o círculo da casa) e o nome. Isso sai sozinho: o `SelectValue`
  copia o `ItemText`, e o avatar mora dentro dele.
- **Espaçamento:** com o avatar de 24, a linha mede 40. Entre as linhas das pessoas vão 4px
  (`gap-1` no grupo) e entre o avatar e o nome 8px, que o `SelectItem` já dá.
  **Escolha minha:** o respiro fica neste campo. Mudar o `Select` do design system mexeria em todos
  os seletores do app; se o dono quiser isso em todos, vira uma mudança no `select.tsx`.

## Fora

- Linha de explicação por opção (opção B).
- Nenhum componente ou token novo no design system.

## Teste

O teste de `titular-do-cartao-field` confere no fonte:

- a casa vem antes de um `SelectSeparator`, com "Cartão da casa" e sem "(sem titular)";
- as pessoas ficam num `SelectGroup` com `SelectLabel` "Pessoas";
- cada pessoa leva `Avatar size="xs"` com `identityToneFor` e `getInitials`.
