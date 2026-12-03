# Cartões · hover "Ver fatura ›" no cartão da grade

Mudança pequena. Mockup aprovado: [`docs/design/cartoes/hover-opcoes.html`](../../design/cartoes/hover-opcoes.html), opção **B**.

## Intenção

O cartão da grade "Seus cartões" (desktop) é um link para o detalhe do cartão, mas no cursor só acende a
borda e o fundo: nada diz que há uma tela depois. O dono quer que o hover mostre isso, dizendo para onde
leva.

## Objetivo

- No cursor (e no foco do teclado) o "final 4821" do canto de cima à direita dá lugar a **"Ver fatura ›"**:
  o "final" esmaece e o "Ver fatura ›" entra esmaecendo, vindo 4px da esquerda, na tinta do texto
  (`text-foreground`). Fora do cursor, volta o "final".
- O resto do hover fica como está (borda, fundo, inclinação do rosto).

## Fora do escopo

- Seta no título (A), rodapé (C), folhas de trás (D), rosto que sobe (E).
- A pilha do telefone (`CardStack`), que não tem hover.

## Restrições

- O gesto segue o dos vizinhos (o `›` de Categorias e Assinaturas): `group` no `Card`, `group-hover:`,
  `group-focus-visible:` e `group-active:`, `duration-(--duration-fast)`, ícone `ChevronRightIcon` de
  `@heroicons/react/16/solid` em `size-4`.
- As duas legendas ocupam a mesma célula (grade de uma célula), para a linha não pular de largura.
- O nome do link (`nomeDoLink`) não muda; o "Ver fatura ›" é `aria-hidden`.
- No toque não há hover: o "final" fica (o `group-hover` já é `(hover: hover)`).
- Tokens só; sem CSS novo no `globals.css`.

## Decisões minhas (para conferir)

- **Sempre "Ver fatura"**, também no cartão "Em dia" (o detalhe abre na fatura aberta).
- **O convidado (`somenteLeitura`) não ganha a troca**: o cartão dele não é link.
- **O cartão inativo ganha**: ele continua sendo link.
- Teste: o cartão com link tem "Ver fatura" `aria-hidden` ao lado do "final"; o convidado não tem.
