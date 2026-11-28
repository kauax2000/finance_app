# Assinaturas: revisão e reconstrução da tela

Data: 28/11/2026 · Rota: `/subscriptions` · Jornada: G8 (`docs/JORNADAS.md` §8)

Mockups aprovados (indicativos, fora do design system):

- Lista: `docs/design/assinaturas/layout-opcoes.html`, opção **A1**.
- Detalhe: `docs/design/assinaturas/detalhe-opcoes.html`, opção **D2**.

## Intenção

O dono abre Assinaturas para **ver as assinaturas e quando cada uma vence**.
A tela de hoje é uma tabela de cadastro (`DataTable` com colunas, seleção em
lote, colunas configuráveis e densidade). Ela serve para manter, não para
responder "o que cai agora". A reconstrução troca o eixo: a tela passa a
ser uma lista ordenada pela próxima cobrança, mais bonita e mais fácil de ler
no telefone, montada do zero com o design system atual.

Referências que levaram ao desenho: Copilot (Recurrings, detalhe com a
próxima cobrança tracejada), Klarna ("Due in", folhinha por linha), Rocket
Money (Coming up / Coming later), Monarch (Monthly). Os links do Mobbin estão
na conversa e nos dossiês de `docs/produto/concorrentes/telas-mobbin/`.

## Objetivos

- Ver de relance o que vence e quando, em ordem de proximidade.
- Distinguir mensal de anual e despesa de receita sem precisar ler.
- Abrir uma assinatura e ver a próxima cobrança, as últimas cobranças e se o
  preço mudou.
- Pausar, editar e excluir sem sair da lista.

## Não objetivos

- Nada de resumo do mês, total mensal, anel ou faixa de total no topo da
  tela. A regra do dono (18/11/2026) é que a análise mora no Painel, e o dono
  recusou a faixa "9 ativas · R$ X por mês" nesta revisão.
- Sem seleção em lote, sem colunas configuráveis e sem densidade.
- Sem calendário do mês (a opção B foi recusada).
- O formulário não muda de campos nem de regras. Ele só passa a usar o
  design system.
- Sem detecção automática de assinaturas e sem "cancelar o serviço".

## Anti-objetivos

- A tela real não pode sair mais pobre que o mockup A1/D2 (ver
  `mockup-e-execucao-iguais` na memória). Se faltar peça no design system,
  a peça é criada ou melhorada lá, com registro, página e teste.
- Não pode virar de novo uma tabela no desktop.
- Não pode repetir o Painel.

## Restrições

- Next da versão do projeto: ler `node_modules/next/dist/docs/` antes de
  mexer em rota ou dados.
- Todas as regras do `AGENTS.md`: componente não nasce em `src/app/`,
  tokens e não literais, Heroicons, `Form` para formulários, raio da escala,
  par de ações (`primary` + `tertiary`), `AdiarMontagem` + `loading.tsx`.
- Dev usa o banco de produção: não gravar dados de teste sem pedir.
- Mudança de jornada: `docs/JORNADAS.md` §8, `docs/atlas/template.html`,
  `python3 docs/atlas/build.py` e republicar o Atlas no mesmo URL, na mesma
  mudança.

## Abordagens consideradas

1. **Lista composta com peças que já existem (escolhida).** Cada grupo é uma
   seção com título e soma. Cada linha é um `Item` com `DateTile`,
   `ColorTile`, valor e "em N dias". A barra é a `Toolbar`. O detalhe é o
   `Sheet` com `ChartBars partial`. Os componentes moram em
   `src/components/subscriptions/`. É o caminho mais curto e segue as telas
   revisadas. O custo é que Contas a pagar, se quiser a mesma lista, vai
   copiar em vez de reusar.
2. **`DataTable` agrupado, como em Transações.** Teria busca, URL, CSV e menu
   de contexto prontos, mas no desktop continua tabela e não chega ao A1.
   Descartada.
3. **Organismo novo no design system ("lista de vencimentos").** Reusável em
   Contas a pagar e no Painel, mas é mais trabalho agora para um caso só.
   Fica para quando a segunda tela pedir.

O dono escolheu a 1.

## O desenho

### Cabeçalho

- **Desktop:** `PageHeader collapse` com o título "Assinaturas" (o padrão das
  telas revisadas). Ações no `PageHeaderActions`: "Nova assinatura"
  (`secondary`, na ponta direita) e um ⋯ (`tertiary`) com "Exportar CSV".
- **Telefone:** subpágina da Você (`/me`), sem título visível; o nome sobe à
  barra ao rolar, como as outras subpáginas. O voltar leva a `/me`.

### Barra (`Toolbar`)

- Busca (`SearchInput`) por nome, categoria e forma de pagar, sem acento.
- Filtro de tipo **Todas · Despesas · Receitas**.
- **Ordenar** (`DropdownMenu` com `DropdownMenuRadioItem indicator="check"`):
  Próxima cobrança (padrão), Nome, Valor.
- Entre a barra e a lista, `--space-block` (16px).
- **Telefone:** espelha Contas a pagar (`src/components/bills/bills-toolbar.tsx`):
  a `Toolbar` fica na tela e o filtro de tipo é publicado no cabeçalho por
  `usePageChromeFilter` (a rota declara o filtro em
  `config/mobile-navigation.ts`, `mobileHeaderFilterFor`, como a de Contas a
  pagar). "Nova assinatura" e "Exportar CSV" seguem o que Contas a pagar faz
  com "Nova conta" e o ⋯ no telefone.

### Lista (A1)

Com a ordem padrão, a lista é agrupada por proximidade da próxima cobrança.
Cada grupo tem um título à esquerda e, à direita, a soma das **despesas** do
grupo (a receita não entra na soma).

| Grupo | Regra |
| --- | --- |
| Próximos 7 dias | próxima cobrança de hoje até hoje + 7 |
| Próximos 30 dias | de hoje + 8 até hoje + 30 |
| Mais tarde | depois de hoje + 30 |
| Pausadas | `is_active = false`, sempre por último, sem soma |

Grupo vazio não aparece. Dentro do grupo, a ordem é a data e, empatando, o
nome.

A data da linha é `next_billing_date ?? start_date`. Se ela já passou (o job
de cobrança atrasou), a linha entra no topo de "Próximos 7 dias" com o
`DateTile tone="overdue"` e a distância "atrasada há N dias" em
`destructive`. O Painel recupera o atraso (`catch_up_recurring_billing`), e a
tela não tenta cobrar.

Com a ordem por Nome ou Valor, a lista fica **plana** (um cartão só), com as
pausadas no fim.

Cada linha (um `Item` dentro de um cartão por grupo, linhas separadas por fio):

- `DateTile` com a próxima cobrança (o mês abreviado sobre o dia).
- `ColorTile` na cor da categoria (`corDaCategoria`), como hoje. **Só do `md`
  para cima**: no telefone a linha tem só a folhinha, como no mockup.
- Nome e, embaixo, "periodicidade · forma de pagar" (ex.: "Mensal · Nubank
  •• 4321", "Anual · Pix").
- À direita: o valor (`MoneyDisplay`) e, embaixo, a distância ("hoje",
  "amanhã", "em 4 dias", "em 3 meses"). A distância vai ao tom de aviso
  (`warning`) quando a cobrança está a 4 dias ou menos.
- Receita: selo "Receita" ao lado do nome e o valor com sinal e em `income`,
  como no mockup.
- Pausada: a linha esmaecida (`inactive`/estado equivalente do `Item`), sem a
  distância.

Toque ou clique abre o detalhe. Clique direito e toque longo abrem o menu da
linha: Editar, Pausar (ou Reativar) e Excluir.

### Detalhe (D2)

Abre como **`Sheet`** (a superfície ancorada do app): folha à direita no
desktop, que no telefone já é o `Drawer`. É o que o
`subscription-detail-sheet.tsx` usa hoje; o componente é refeito por dentro,
não trocado de superfície. Ganha URL: **`/subscriptions?sub=<id>`** abre o
detalhe e fechar tira o parâmetro. O nome `sub` é o que o "Ver origem" do
detalhe do lançamento (`transaction-detail-sheet.tsx`) já manda para esta
tela e que ela hoje ignora: o link passa a funcionar sem mudar quem o
escreve.

De cima para baixo:

1. Cabeçalho da folha com ⋯ (Editar, Excluir) e ×.
2. Identidade centrada: `ColorTile` grande, nome e o valor grande com a
   periodicidade ("R$ 55,90 /mês").
3. **Próxima cobrança**: bloco com o `DateTile`, "Próxima cobrança: quarta,
   2 dez" e "em 4 dias · cai no cartão Nubank •• 4321". Pausada: o bloco diz
   que está pausada e não mostra data.
4. **Últimas cobranças**: `ChartBars` com as últimas até 6 cobranças
   vinculadas (`transactions.subscription_id`) e a próxima como barra
   tracejada (`partial`). Ao lado do título, o link "Ver em Transações"
   (`/transactions?sub=<id>`). Quando o valor mudou entre as cobranças
   mostradas, uma frase embaixo com a mudança mais recente: "Subiu de R$ 49,90 para R$ 55,90 em
   agosto" (ou "Caiu…"). Embaixo, "Já pago: R$ 1.073,80 em 20 cobranças".
   Sem cobranças, o bloco diz que nenhuma cobrança caiu ainda.
5. **Detalhes** em linhas: Ativa (`Switch`), Periodicidade ("Mensal, todo
   dia 2"; "Semanal, toda quarta"; "Anual, todo 14 de março"), Categoria,
   Forma de cobrança, Desde (mês e ano do início).
6. Observações, se houver.
7. Rodapé: **Editar** (`primary`) e **Pausar**/**Reativar** (`tertiary`).

Editar continua dentro da folha, como hoje (`launchInEditMode`). Excluir abre
o `AlertDialog` de hoje ("Lançamentos já registrados no extrato não são
removidos").

### Formulário

Mesmos campos e regras de hoje (nome, Despesa/Receita, valor,
periodicidade, próxima cobrança, forma, cartão, categoria, observações),
aberto por "Nova assinatura", `?new=1` e a paleta. Os dois wireframes saem da
tela de assinaturas:

- "Receita recorrente" vira o segmento Despesa · Receita com o
  `TransactionTypeSegment` (o `Tabs` sem painel do lançamento).
- "Conta ou assinatura?" vira uma `CollapsibleRow` no topo do formulário,
  com a explicação e o link para `/bills?new=1`.

O `ReceitaRecorrenteMarcador` some da lista (o selo é um `Badge`). O arquivo
`conta-ou-assinatura` também é usado em `bill-form-fields.tsx`: ele só sai de
`src/components/wireframe/` se Contas a pagar deixar de usá-lo, o que não é
desta mudança.

### Estados

- **Carregando:** `loading.tsx` e `SubscriptionsPageSkeleton` redesenhados na
  forma nova (grupo com título e linhas com folhinha), pelo `AdiarMontagem`.
- **Vazio (nenhuma assinatura):** `EmptyStateGhost` com "Nova assinatura",
  como hoje.
- **Busca ou filtro sem resultado:** `EmptyStateIcon variant="stack"` com
  "Limpar filtros".
- **Erro de carga:** o `CardMessage` de hoje.

### Estado na URL

`q` (busca), `tipo` (`despesa` | `receita`), `ordem` (`nome` | `valor`;
ausente é a próxima cobrança), `sub` (detalhe aberto) e `new=1`. Saem
`page`, `status` e o `sort` da tabela. Trocar de carteira zera tudo.

A paleta e o Painel continuam mandando a assinatura para
`/transactions?sub=`. Fazê-los abrir o detalhe novo é outra mudança de
jornada, fora desta.

### Dados

- Lista: o `rpc_fetch_subscriptions_page_bundle` e o `useSubscriptionsPageBundle`
  de hoje.
- Detalhe: as cobranças da assinatura em `transactions` (o detalhe de hoje já
  consulta `id, amount, date`). Mutations de `src/lib/subscriptions/mutations`
  sem mudança.
- Nenhuma migração.

## Decisões do dono

- Eixo da tela: lista por data da cobrança (A1). Recusadas: calendário (B),
  linha do tempo (A2), mês com cobradas (A3), híbrido (H) e cartões (C1–C3).
- Sem faixa de total no topo.
- Detalhe com barras das últimas cobranças (D2), e não em linhas (D1).
- Sem seleção em lote; exportar no ⋯; ação da linha no clique direito e no
  toque longo.
- Construção pela abordagem 1.

## Decisões minhas (o dono pode corrigir)

- Os nomes e os cortes dos grupos (7 e 30 dias). O mockup dizia "Esta semana"
  e "Próximas semanas"; os títulos novos dizem o que o corte realmente é.
- A soma do grupo conta só despesas.
- Ordenar por Nome ou Valor desfaz os grupos.
- O tom de aviso a 4 dias ou menos.
- Receita com sinal e em `income`, como no mockup (hoje o valor é neutro).
- O link "Ver em Transações" no título das barras, e não nas barras.
- Os parâmetros de URL em português (`tipo`, `ordem`).
- O detalhe abre por `?sub=`, o nome que o "Ver origem" do lançamento já usa.
- O detalhe continua no `Sheet` (o mockup D2 é a folha à direita).
- O telefone espelha a barra de Contas a pagar.
- No telefone a linha não tem o `ColorTile`, como no mockup.
- Cobrança atrasada fica no topo de "Próximos 7 dias", em `destructive`.
- "Já pago" e as barras saem da consulta de cobranças que o detalhe já faz
  no cliente.

## Deixado para quem constrói

- Se o `Item` precisar de algo novo para a folhinha na mídia (ex.: um degrau
  ou alinhamento), criar no design system com registro, docs e teste
  (autorização permanente do dono).
- As funções puras (agrupar, a distância "em N dias", o texto da
  periodicidade, a frase de mudança de preço) com testes unitários.
- A passada final: screenshot da tela real ao lado do mockup, no desktop e a
  375px, nos temas claro e escuro, e correção das diferenças.
- Verificação: `npx tsc --noEmit && npm run lint && npm run test:unit` e
  `npm run ds:audit -- src/app/(app)/subscriptions src/components/subscriptions`.
