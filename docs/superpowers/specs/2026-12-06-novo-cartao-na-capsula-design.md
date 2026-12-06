# "+ Novo cartão" na cápsula do topo (telefone) — design curto

Data: 06/12/2026 · Tamanho: mudança pequena.

## Por quê

No telefone, a tela de Cartões tem uma linha inteira só com o botão "+ Novo cartão" acima do "Resumo". O dono quer
o "+" junto da lupa, na cápsula do topo, como o "⋯" já mora no detalhe da categoria e no do cartão.

## Objetivo / não-objetivos

- Objetivo: em `/credit-cards`, no telefone, a cápsula do topo vira `[lupa | +]`; a linha "+ Novo cartão" do corpo sai.
- Não-objetivo: desktop (o "Novo cartão" do cabeçalho da página fica); o seletor de carteira do centro não muda.
- Anti-objetivo: a cápsula crescer depois do carregamento (o "+" tem de nascer com a rota).

## Abordagens

- **Publicar o "+" pelo caminho do "⋯" (escolhida):** `usePageChromeMenu` já põe a ação da tela na ponta parada
  da cápsula (`TopBarActionGroup end`), e a rota já declara um botão inerte enquanto a tela carrega.
- Um botão solto fora da cápsula: descartado, destoa do "⋯" e do filtro.

## Desenho

1. `page-client.tsx` de Cartões, no telefone: publica com `usePageChromeMenu` um `TopBarAction` `plate`,
   `label="Novo cartão"`, ícone `PlusIcon`, `disabled={!canCreateCard}`, `onClick` abre o cadastro (o mesmo
   `setCreateOpen(true)`). Convidado (`!podeEscrever`) publica `null`: só a lupa. O nó é memorizado (`useMemo`).
2. A `Toolbar` com o "+ Novo cartão" do corpo sai.
3. A rota `/credit-cards` declara o "+" inerte (mesmo vidro, `aria-disabled`, rótulo "Novo cartão") enquanto a tela
   não publica, numa função nova em `src/config/mobile-navigation.ts`, irmã de `mobileHeaderMenuFor`
   (que segue só para o "⋯" e continua decidindo o seletor de carteira).
4. `docs/JORNADAS.md` e Atlas: "com 'Novo cartão' na barra da lista" vira "com o '+' (Novo cartão) na cápsula do
   topo, junto da lupa".

## Calls meus

- A função nova devolve o rótulo da ação (`"Novo cartão"`) ou `null`, para o botão inerte ter o mesmo nome acessível.
- Com o "+" publicado, o filtro não existe nessa rota, então a cápsula fica com duas ações, dentro do limite dela.
