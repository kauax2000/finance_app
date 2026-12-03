# Cartões: a grade "Seus cartões" com o nome em cima (A2)

Data: 2 de dezembro de 2026. O que muda: o cartão da grade do desktop, em `src/components/credit-cards/cartao-da-grade.tsx`, e o teste dele. O mockup aprovado é `docs/design/cartoes/grade-opcoes.html`, versão **A2**.

## Por que

A grade tem três problemas:
- Com um cartão só, a ficha repete os números dos três painéis de cima.
- O nome aparece cortado dentro do rosto ("BRADESCO VISA…").
- O "Adicionar cartão" ocupa um cartão inteiro, com mais de 300px, só para ser um botão.

A2 deixa o nome visível e põe o valor a pagar em destaque. O limite continua com a barra, porque é o único dado do cartão que precisa de desenho.

## O desenho

Cada cartão da grade, de cima para baixo:

1. **Título:** o nome inteiro do cartão (`card.name`, em `font-medium`, cortado com "…" só se não couber) e, à direita, "final 3063" em texto apagado.
2. **Rosto:** `RegisteredCreditCardFace`, sem o nome dentro. O rosto ganha a prop `showName` (padrão `true`), e a grade passa `false`. O detalhe do cartão e a pilha do telefone não mudam.
3. **A pagar:** o rótulo "A pagar" em texto apagado. Embaixo, numa linha, o valor de `faturas[0].amount_estimated` (`MoneyDisplay`, maior que hoje) e o selo do prazo à direita. O selo é o `principal.selo` de hoje, no mesmo `Badge`. Sem fatura, a linha mostra "Em dia" no lugar do valor.
4. **Fatura aberta:** uma linha miúda em texto apagado, "fatura aberta R$ 6.632,87 · fecha 26/12".
5. **Limite:** uma linha com "Limite" à esquerda e "R$ 5.780 livres de R$ 8.000" à direita, com a `LimitBar size="sm"` embaixo. Sem limite, aparece "não cadastrado" e não há barra.

Os blocos 3, 4 e 5 não têm fios entre si: o espaçamento separa um do outro.

- O "Adicionar cartão" tracejado sai da grade. Quem adiciona é o "Novo cartão" que já existe no cabeçalho da página.
- O cartão continua inteiro como link, com o mesmo `aria-label`.

## Abordagens consideradas

Estão todas no mockup e foram comparadas com a versão de hoje:
- **A:** ficha em duas linhas.
- **A2:** nome em cima. É a escolhida.
- **A3:** a pagar e a fatura aberta lado a lado.
- **A4:** uma faixa de estado no topo do cartão.
- **B** (rosto ao lado) e **C** (lista) foram descartadas pelo dono.

## Fora do escopo

- **O convidado** (`somenteLeitura`): o cartão dele continua como hoje, só com o título acima do rosto. Ele não tem valores de fatura.
- **A pilha do telefone** (`CartoesPilha`), os painéis e o detalhe do cartão.
- **Os defeitos do rosto** que aparecem no print: o selo VISA com pouco contraste e o ícone sobre a validade. Ficam para outra mudança.

## Decisões de quem escreveu

- No mockup, o "+ Adicionar" ia no título da seção. Escolhi não colocar, porque o "Novo cartão" do cabeçalho já faz isso, e seriam dois botões de adicionar na mesma tela. Sem os painéis, a seção nem tem título.
- O valor do "A pagar" vai para `text-xl font-semibold`, como o valor do convidado já usa hoje.

## Restrições

As do design system (`AGENTS.md`):
- usar só tokens;
- usar os componentes do catálogo (`Badge`, `MoneyDisplay`, `LimitBar`, `Card`);
- não criar componente em `src/app/`.

A remoção do tracejado não muda nenhum caminho: o "Novo cartão" abre o mesmo diálogo de antes.
