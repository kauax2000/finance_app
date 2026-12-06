# "Todos os cartões" no telefone — Destaque e par (design curto)

Data: 06/12/2026 · Tamanho: mudança pequena (um componente, só no telefone).

## Por quê

Hoje, no telefone, a seção é um carrossel de três painéis iguais (Pagar, Limite, Gasto): um por vez, e Limite e
Gasto só aparecem arrastando. Os três têm o mesmo peso e nada diz o que é urgente. O dono pediu melhorar design,
layout e usabilidade da seção no mobile e escolheu a opção A dos mockups
(`docs/design/mockups/todos-os-cartoes-opcoes.html`).

## Objetivo / não-objetivos

- Objetivo: o que pede ação (a fatura a pagar) vem primeiro e largo; Limite e Gasto ficam sempre à vista, sem arrastar.
- Não-objetivo: desktop (`layout="grade"`) não muda. A pilha "Seus cartões" não muda.
- Anti-objetivo: perder qualquer ação de hoje (Já paguei, +N faturas, Cadastrar limite com escolha de cartão).

## Abordagens consideradas

- **A · Destaque e par (escolhida):** Pagar largo em cima; Limite e Gasto lado a lado embaixo, menores.
- B · Lista resumo: um cartão com três linhas tocáveis. Mais calma, mas a fatura perde o destaque.
- C · Carrossel enxuto: painéis menores, dois à vista. Muda menos, mas segue escondendo o Gasto.

## O desenho (decidido)

Só no `layout="carrossel"` de `CartoesPaineis` (`src/components/credit-cards/cartoes-paineis.tsx`), que passa a
ser uma pilha, sem `Carousel` nem pontinhos:

1. **Pagar, largo:** ladrilho + título "Fatura a pagar" com o nome do cartão embaixo; à direita um chip com o prazo
   ("vence em 5 dias", tom do estágio: âmbar/coral/vermelho). Valor 2xl. Embaixo, dois botões de 44px:
   "Já paguei" (`secondary`, ocupa o resto da linha) e "Ver fatura" (leva a `creditCardDetailPath(card.id)`).
   "+N faturas" continua como link. Sem fatura: "Em dia", ladrilho verde, sem botões.
2. **Limite e Gasto, lado a lado** (`grid-cols-2`), cartões compactos: ladrilho pequeno + rótulo
   ("Limite livre", "Em aberto"), valor lg sem centavos, e embaixo a barra (Limite) ou as barrinhas (Gasto), e uma
   linha curta de contexto ("1 cartão sem limite · cadastrar" / "65% acima de nov."). O "cadastrar" abre o mesmo
   fluxo de hoje (um cartão: direto o `LimiteDialog`; vários: o menu "Qual cartão?").
3. **Título da seção** no telefone: "Resumo", sem contagem.

Mesmos dados, mesmas cores de estado e mesmas regras de hoje (`faturaMaisAntiga`, `estagioDaFatura`,
`fraseDaComparacao`, `CARD_LIMIT_BANDS`). Raios do design system (`rounded-tile` etc.).

## Calls meus (pode corrigir)

- Valores do par sem centavos, para caber em meia largura de 375px; a frase de acessibilidade leva o valor inteiro.
- "Ver fatura" vai ao detalhe do cartão da fatura mais antiga.
- O título "Resumo" só no telefone; no desktop segue "Todos os cartões · N cartões".

## Para quem constrói

Testes em `cartoes-paineis` para: a pilha no telefone (sem carrossel), "Em dia" sem botões, o "cadastrar" com 1 e
com 2+ cartões sem limite, e o par com valor sem centavos. Atualizar `docs/JORNADAS.md` / Atlas se a jornada de
Cartões descrever o carrossel.
