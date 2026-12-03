# Cartões · a ficha do cartão da grade numa barra só (D)

Mudança pequena, com uma extensão do design system. Mockup aprovado:
[`docs/design/cartoes/ficha-opcoes.html`](../../design/cartoes/ficha-opcoes.html), opção **D**.

## Intenção

A parte de baixo do cartão da grade "Seus cartões" (a `Ficha`, em `cartao-da-grade.tsx`) empilha "A pagar",
"fatura aberta · fecha" e "Limite" em três blocos: a linha da fatura aberta quebra em duas na grade de três
colunas, os dois valores não dizem qual é qual, e "Limite não cadastrado" ocupa uma linha sem levar a nada.
O dono quer melhorar design, layout e usabilidade dessa parte; escolheu a versão em que a barra do limite
conta tudo.

## Objetivo

A ficha vira um `LimitBar` só, com a legenda em linhas de valor:

```
[███▓▓░░░░░░░░░░░░░░░]                     ← a barra (fechada · aberta · parcelas)
R$ 5.860,00 disponível        de R$ 8.000,00
● A pagar · vence em 7 dias       R$ 1.200,00
● Aberta · fecha 27/12              R$ 640,00
◌ Parcelas futuras                  R$ 300,00
```

- **Com limite**: a barra e o texto de hoje do `LimitBar` ("R$ X disponível" / "de R$ Y"; acima do limite,
  "R$ X acima do limite"), e embaixo uma linha por trecho com valor: **"A pagar · {selo}"** (a fechada; o
  texto do selo na cor do tom: vermelho `text-destructive`, âmbar `text-warning-muted-foreground`, neutro na
  tinta apagada), **"Aberta · fecha DD/MM"** e **"Parcelas futuras"**, cada uma com o ponto da cor do trecho.
- **Sem limite**: o trilho é o total em aberto (fechada + aberta), sem trecho vazio; o texto diz
  **"R$ X em aberto"** à esquerda e **"sem limite cadastrado"** à direita, na tinta apagada. Sem botão.
  As linhas da legenda são as mesmas, sem "Parcelas futuras" (sem limite, a lista não as calcula).
- **Linha com valor zero não aparece.** Sem nada em aberto e sem limite, o texto é "Nada em aberto" e o
  trilho fica vazio.
- Sai o bloco "A pagar" grande com o `Badge`: o selo vira parte do rótulo da linha "A pagar".

## Fora do escopo

- O cartão do convidado (`somenteLeitura`): fica como está.
- O painel "Limite" de cima e o resumo do detalhe do cartão: usam o `LimitBar` com o padrão de hoje, que não
  muda.
- Botão de cadastrar limite no cartão (recusado: o painel de cima já tem).
- O hover "Ver fatura ›" e a luz do cartão, já feitos.

## Abordagens consideradas

1. **Estender o `LimitBar`** (escolhida): `limite` aceita `null` (sem limite) e a legenda ganha a forma com
   valores. Uma peça só no design system; quem não passa as props novas não muda.
2. Montar a legenda na tela com `legend={false}`: não basta, porque sem limite o texto do `LimitBar` diria
   "R$ 0 disponível"; a peça teria de mudar de qualquer jeito, e a legenda viraria markup de tela.
3. Desenhar a barra na tela: viola o design system (nenhuma tela desenha peça à mão).

## Restrições

- **`LimitBar`** (autorização permanente do dono para o design system; invariante 8):
  - `limite: number | null`. Com `null`, o trilho é a soma dos trechos e o texto é "R$ X em aberto" /
    "sem limite cadastrado" ("Nada em aberto" com soma zero); `disponivel` é ignorado. O nome acessível segue
    a mesma regra.
  - `legend?: boolean | "values"`. `"values"` põe uma linha por trecho não zerado: ponto, rótulo, valor
    (`currencyBRL`, `nums`), e `labels?: Partial<Record<"fechada" | "aberta" | "parcelas", ReactNode>>`
    troca o rótulo de cada linha (o padrão são os nomes de hoje). A legenda segue `aria-hidden`: o nome da
    barra já soma os valores.
  - Página de docs (`src/app/designsystem/docs/limit-bar.tsx`) com os dois casos novos, e
    `limit-bar-versions.test.ts` cobrindo `limite={null}`, a legenda com valores e o zero que some.
  - `LimitBarSkeleton` ganha a forma da legenda com valores, para o esqueleto da página de Cartões
    (`credit-cards-page-skeleton.tsx`) ter o desenho novo.
- Tokens só, sem hex; nada no `globals.css`. O par de linhas rótulo/valor não leva `gap` de identidade.
- **Não tocar** em `src/components/ui/chart.tsx` nem `chart-versions.test.ts` (trabalho do dono).

## Decisões minhas (para conferir)

- O texto do `LimitBar` fica **embaixo** da barra, como é hoje no componente (no mockup estava em cima):
  mantém o painel e o detalhe iguais.
- O valor de "A pagar" é `limite.segmentos.fechada` (com limite) ou a soma das `faturas` (sem limite): o
  mesmo número que a barra desenha, e não só a próxima fatura.
- O "fecha DD/MM" usa o `fechaEm` que a ficha já tem.
