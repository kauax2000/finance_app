# Cartões — lista v3 (três painéis) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer a lista `/credit-cards` na opção A: frase de situação no cabeçalho, três painéis de todos os cartões (Pagar, Limite, Gasto), grade de cartões com a ficha organizada e, no telefone, os painéis em carrossel sobre a pilha.

**Architecture:** As contas novas (série de faturas, fatura anterior no mesmo ponto do ciclo, frase de situação, fatura mais antiga) moram em `src/lib/credit-cards/painel.ts`, puras e testadas. Os painéis são um componente em `src/components/credit-cards/cartoes-paineis.tsx` que recebe esses números prontos. A página só compõe. As peças antigas (Resumo, Vencimentos, Totais, gráfico grande) saem.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, TanStack Query, Vitest (SSR com `renderToStaticMarkup` e leitura de fonte com `@/test/fonte`), design system em `src/components/ui/`.

**Spec:** `docs/superpowers/specs/2026-12-02-cartoes-lista-v3-design.md` (mockup: `docs/design/cartoes/lista-v2-opcoes.html`, opção A).

## Global Constraints

- Trabalho na worktree `finance-app-cartoes`, branch `cartoes-redesign` (a partir de `b6074555`). Servidor: `npx next dev --webpack -p 3001`.
- Os três painéis somam os cartões **ativos**; o que é de um cartão mora no cartão da grade.
- Nada de componente declarado em `src/app/`; tokens do `globals.css`, nenhuma cor crua; Heroicons pelo tamanho (`16/solid` para `size-4` e menor, `20/solid` para `size-5`, `24/outline` para `size-6`+); `hover:` com par de toque; dinheiro em `MoneyDisplay`/`currencyBRL`, datas pelos helpers de `@/lib/transaction-date`.
- Peça nova em `src/components/ui/` entra com registry, página de docs, `<comp>-versions.test.ts` e bullet no `AGENTS.md` (invariante 8). Preferir peças que já existem: `Card`, `CardHeader`/`StatCardIcon`, `MoneyDisplay`, `DescriptionList`, `LimitBar`, `ChartBars`, `Carousel`, `Badge`, `Button`.
- Copy em português, como escrita no spec ("Já paguei a de <mês>", "Ver todas", "Cadastrar limite", "Primeira fatura destes cartões", "N% abaixo/acima de <mês> no mesmo ponto (R$ X)", "igual a <mês> no mesmo ponto").
- O convidado (`!isAdulto`) não vê frase, painéis nem "Adicionar cartão" (a RLS só devolve as compras dele).
- Mudança de jornada inclui `docs/JORNADAS.md` e `docs/atlas/template.html` + `python3 docs/atlas/build.py` na mesma tarefa (a 6).
- Verificação por tarefa: `npx tsc --noEmit -p .`, `npx eslint <arquivos>`, `npm run ds:audit -- <arquivos de tela>`, `npx vitest run <testes da área>`. Nunca a suíte E2E.

## Review Focus

1. **Cartão sem fatura anterior** (cadastrado no meio do ciclo passado ou neste): entra no número do Gasto e fica fora da comparação; com todos assim, "Primeira fatura destes cartões". Teste em `painel.test.ts` (Tarefa 1).
2. **Dia do ciclo maior que o ciclo anterior** (ciclo de 31 dias contra um de 30): o corte do anterior não passa do fechamento dele. Teste na Tarefa 1.
3. **Duas faturas vencidas no mesmo dia em cartões diferentes**: "Já paguei" paga a do cartão que `montarCartoesDaLista` põe primeiro, e o botão diz o mês dela. Teste na Tarefa 1.
4. **Offline ao tocar "Já paguei"**: `pagarFaturaDoPainel` devolve erro em toast e o painel não muda. Teste na Tarefa 2.
5. **Vários cartões sem limite**: "Cadastrar limite" vira menu com os nomes; um só, link direto `?editar=1`. Teste na Tarefa 2.

---

### Task 1: As contas dos painéis

**Files:**
- Create: `src/lib/credit-cards/painel.ts`
- Test: `src/lib/credit-cards/painel.test.ts`

**Interfaces:**
- Consumes: `buildCardMonthlyInvoiceSnapshot`, `statementCloseOnOrBefore`, `nextCloseAfter`, `previousStatementCloseBefore`, `sumCreditCardExpensesInWindow`, `sumCreditCardRefundsInWindow` (`@/lib/credit-card-billing`); `sumProjectedCreditCardInstallmentsInWindow` (`@/lib/credit-card-installment-projection`); `CartaoDaLista`, `resumoDosCartoes` (`@/lib/credit-cards/lista`); `ParteDaFrase` (`@/lib/composicao-do-mes`).
- Produces:
  - `type MesDaSerie = { ym: string; rotulo: string; valor: number; aberta: boolean }`
  - `serieDasFaturas(args: { cards: Pick<CreditCard,"id"|"closing_day"|"due_day">[]; transactions: CcTxRow[]; installmentPlans: WorkspaceInstallmentPlan[]; today: Date; meses: number }): MesDaSerie[]` — soma dos cartões por mês de fechamento, do mais antigo ao da fatura aberta; meses vazios do começo saem. (É a `buildCardInvoiceSeries` do `credit-cards-history-chart.tsx`, movida e somada.)
  - `type MesmoPonto = { atual: number; anterior: number | null; ymAnterior: string }`
  - `mesmoPontoDaFaturaAnterior(args: { card: Pick<CreditCard,"id"|"closing_day"|"due_day"|"created_at">; transactions: CcTxRow[]; installmentPlans: WorkspaceInstallmentPlan[]; today: Date }): MesmoPonto`
  - `type GastoDosCartoes = { atual: number; anterior: number | null; variacao: number | null; ymAnterior: string; fechaAteYmd: string | null }`
  - `gastoDosCartoes(args: { cards: …; transactions; installmentPlans; today }): GastoDosCartoes` — soma de `mesmoPontoDaFaturaAnterior` dos ativos; `anterior` soma só os cartões com anterior (null se nenhum); `variacao = (atualDosComAnterior − anterior) / anterior`.
  - `fraseDaSituacao(lista: CartaoDaLista[], today: Date): ParteDaFrase[] | null`
  - `faturaMaisAntiga(lista: CartaoDaLista[]): { bill: VirtualCreditCardBill; card: CreditCard } | null`

**Regras que os testes pinam:**
- `mesmoPontoDaFaturaAnterior`: janela aberta `[a, b]` e anterior `[pa, pb]`; `dia = dias inteiros entre a e hoje` (0 no primeiro dia); `corte = min(pa + dia, pb)`. `atual = committedTotal` da fatura aberta (lançado + parcelas projetadas). `anterior = (despesas sem `installment_plan_id` − estornos) em [pa, corte] + despesas com `installment_plan_id` em [pa, pb] inteiras + `sumProjectedCreditCardInstallmentsInWindow` em [pa, pb]`. `anterior = null` quando `card.created_at` é depois de `pb` ou quando a janela anterior não tem nenhuma despesa nem parcela.
- `fraseDaSituacao`, na ordem do spec: vencida → `["Você tem ", forte("3 faturas para pagar"), "; a mais antiga venceu há 53 dias."]` (singular: "Você tem **1 fatura para pagar**; ela venceu há D dias."); fechada no prazo → "A próxima fatura vence em D dias (R$ X)." (X = soma das que vencem nesse dia; "hoje", "amanhã"); nada → "Nenhuma fatura para pagar. A próxima fecha em D dias."; sem ativos → `null`.
- `faturaMaisAntiga`: a primeira fatura de `lista` ativa por `due_date_ymd`, empate pela ordem da lista.

- [ ] **Step 1: Escrever os testes**

`painel.test.ts`, com cartões e lançamentos montados à mão (o padrão de `cartao-da-grade.test.ts`), cobrindo:
`serieDasFaturas` soma dois cartões no mesmo mês e corta os meses vazios do começo; `mesmoPontoDaFaturaAnterior` com hoje no dia 6 do ciclo (compra avulsa no dia 4 do anterior entra, no dia 9 não; parcela no dia 20 do anterior entra inteira); ciclo de 31 contra 30 (corte = fechamento anterior); cartão criado depois do fechamento anterior → `anterior: null`; `gastoDosCartoes` com um cartão sem anterior (entra em `atual`, fora de `variacao`); as quatro frases de `fraseDaSituacao` com o texto exato; `faturaMaisAntiga` com empate de vencimento.

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/credit-cards/painel.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3: Implementar `painel.ts`** com as assinaturas acima; `serieDasFaturas` reaproveita o corpo de `buildCardInvoiceSeries` (o arquivo do gráfico sai na Tarefa 5).
- [ ] **Step 4: Rodar e ver passar** — mesmo comando → PASS; `npx tsc --noEmit -p .` limpo.
- [ ] **Step 5: Commit** — `feat(cartoes): as contas dos painéis da lista`.

### Task 2: Os três painéis

**Files:**
- Create: `src/components/credit-cards/cartoes-paineis.tsx`
- Test: `src/components/credit-cards/cartoes-paineis.test.ts`

**Interfaces:**
- Consumes: Tarefa 1; `pagarFaturaDoPainel` (`@/components/dashboard/dashboard-faturas-a-pagar`); `resumoDosCartoes`, `CartaoDaLista`; `estagioDaFatura` (`@/lib/credit-cards/fatura-estagio`); `creditCardDetailPath` (`@/config/navigation`).
- Produces:
  - `CartoesPaineis(props: { lista: CartaoDaLista[]; gasto: GastoDosCartoes; serie: MesDaSerie[]; onPago: () => void | Promise<void>; layout: "grade" | "carrossel" })` — os três `Card` iguais (`grade`: `grid gap-(--space-block) md:grid-cols-3`; `carrossel`: `Carousel` com um painel e a ponta do próximo à vista, `CarouselDots`).
  - `PainelPagar`, `PainelLimite`, `PainelGasto` (exportados para teste).

**Regras:**
- Pagar: número `resumo.aPagar`; contexto "N faturas · a mais antiga venceu DD/MM" / "N faturas · a próxima vence DD/MM" / "Nada para pagar"; "Já paguei a de <mês do fechamento por extenso>" (`primary`) chama `pagarFaturaDoPainel` com `faturaMaisAntiga` e, ao dar certo, `onPago`; com 2+ faturas, "Ver todas" (`tertiary`, `Link` para `/bills?modo=pendentes`); tom de perigo só com vencida, aviso de 0 a 4 dias (`estagioDaFatura`).
- Limite: com algum limite, `resumo.disponivel`, "livres de R$ <soma>" e `LimitBar` somando os segmentos; "N cartões sem limite" quando há ativos sem limite. Sem nenhum: "—", "Nenhum cartão com limite cadastrado", "Cadastrar limite" (`secondary`): um cartão sem limite → `Link` para `${creditCardDetailPath(id)}?editar=1`; vários → `DropdownMenu` com os nomes, cada um esse link.
- Gasto: número `gasto.atual`, "faturas abertas · fecham até DD/MM"; frase de comparação no tom de dinheiro (abaixo `success`, acima `warning`, ±5% neutro "igual a <mês> no mesmo ponto"); `anterior === null` → "Primeira fatura destes cartões"; miniatura `ChartBars` com `serie.slice(-8)`, sem eixo nem grade, `aspect="auto"`, altura fixa, a última fechada `selected`, a aberta em `partial`, com os meses no eixo X.

- [ ] **Step 1: Testes** (`renderToStaticMarkup`, como `cartao-da-grade.test.ts`): Pagar com vencida mostra o valor, "venceu", o botão "Já paguei a de outubro" e "Ver todas"; sem fatura, "Nada para pagar" e nenhum botão; Limite sem limite com um cartão gera `href="/credit-cards/<id>?editar=1"`, com dois gera o gatilho do menu; Gasto com `variacao −0,12` diz "12% abaixo de novembro no mesmo ponto"; com `anterior: null`, "Primeira fatura destes cartões"; `pagarFaturaDoPainel` mockado com erro não chama `onPago` (Review Focus 4).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar; `npx tsc`, `npx eslint`, `npm run ds:audit -- src/components/credit-cards/cartoes-paineis.tsx`.**
- [ ] **Step 5: Commit** — `feat(cartoes): os três painéis da lista`.

### Task 3: O cartão da grade com a ficha e o "Adicionar cartão"

**Files:**
- Modify: `src/components/credit-cards/cartao-da-grade.tsx`
- Test: `src/components/credit-cards/cartao-da-grade.test.ts`

**Interfaces:**
- Produces: `CartaoDaGrade({ item, somenteLeitura })` (mesma assinatura); `CartoesGrade({ lista, somenteLeitura, onAdicionar?: () => void })` — com `onAdicionar`, o último item é o `Card variant="dashed"` "Adicionar cartão" (um `button`).
- Remove: `CartoesTotais` (os totais viraram painéis).

**Regras:** embaixo do rosto (o `CreditCardFaceTilt` de hoje), `DescriptionList` dividida por fios em três linhas: **A pagar** (selo `TOM_DO_SELO` + valor da fatura fechada mais antiga; sem fatura, "nada a pagar"), **Fatura aberta** ("fecha DD/MM" + valor), **Limite** ("R$ X livres de Y" + `LimitBar size="sm"` sem legenda; sem limite, "não cadastrado"). O convidado: sem valores nem limite, sem link, como hoje. O nome acessível do link continua o de `nomeDoLink`.

- [ ] **Step 1: Atualizar os testes** (os de `CartoesTotais` saem; novos: as três linhas com o texto exato; o tracejado só com `onAdicionar`).
- [ ] **Step 2: Rodar e ver falhar.** **Step 3: Implementar.** **Step 4: Rodar e ver passar; tsc, eslint, ds:audit.**
- [ ] **Step 5: Commit** — `feat(cartoes): a ficha do cartão da grade`.

### Task 4: A página e o "?editar=1" do detalhe

**Files:**
- Modify: `src/app/(app)/credit-cards/page-client.tsx`, `src/components/credit-cards/credit-cards-page-skeleton.tsx`, `src/app/(app)/credit-cards/[cardId]/page-client.tsx`
- Test: `src/app/(app)/credit-cards/lista-erro.test.ts` (ampliar) ou `src/components/credit-cards/lista-v3.test.ts` (novo, leitura de fonte), `src/lib/papeis/app-do-convidado.test.ts` (ajustar)

**Regras:**
- Desktop: `PageHeader collapse` com "Cartões", `PageHeaderDescription` com `fraseDaSituacao` (as partes fortes em `font-semibold`), "Novo cartão" `secondary`; depois `CartoesPaineis layout="grade"` e `CartoesGrade onAdicionar`.
- Telefone (`useIsMobile`): a frase no topo, `CartoesPaineis layout="carrossel"`, a `CartoesPilha` de hoje; a barra com "Novo cartão" segue. Saem `CartoesResumo`, `CartoesProximosVencimentos` e `CreditCardsHistoryChart` da página.
- Convidado: sem frase, sem painéis, sem `onAdicionar`.
- Os números vêm de um `useMemo` com um `today` só (como o `telefone` de hoje): `montarCartoesDaLista`, `gastoDosCartoes`, `serieDasFaturas(meses: 8)`, `fraseDaSituacao`. `onPago` invalida os domínios de cartão (`invalidateWorkspaceData`, como o cadastro).
- Esqueleto: a forma nova (frase, três painéis, grade) no desktop; frase, um painel e a pilha no telefone.
- Detalhe: `?editar=1` abre o Editar uma vez, depois que o cartão carrega, e some da URL (`router.replace`), como o `?new=1` da lista; o convidado ignora.

- [ ] **Step 1: Testes de fonte** (a página monta `CartoesPaineis` nas duas formas e não importa mais `CartoesResumo`, `CartoesProximosVencimentos`, `CreditCardsHistoryChart`; o convidado não vê painéis; o detalhe lê `editar`).
- [ ] **Step 2: Rodar e ver falhar.** **Step 3: Implementar.** **Step 4: Rodar e ver passar; tsc, eslint, ds:audit nos dois `page-client`.**
- [ ] **Step 5: Ver no navegador (3001), desktop e telefone (375px), com o cartão real; sem E2E.**
- [ ] **Step 6: Commit** — `feat(cartoes): a lista em três painéis`.

### Task 5: Tirar as peças antigas

**Files:**
- Delete: `src/components/credit-cards/cartoes-resumo.tsx`, `cartoes-resumo.test.ts`, `cartoes-proximos-vencimentos.tsx`, `credit-cards-history-chart.tsx` (e testes deles, se houver)
- Modify: quem ainda importar `diaMesCurto`/`fraseDaData` de `cartoes-proximos-vencimentos` (mover o que ainda servir para `src/lib/credit-cards/painel.ts`)

- [ ] **Step 1:** `grep -rn` pelos nomes; mover o que ainda é usado; apagar o resto.
- [ ] **Step 2:** tsc, eslint, `npx vitest run src/components/credit-cards src/lib/credit-cards "src/app/(app)/credit-cards" src/lib/papeis`.
- [ ] **Step 3: Commit** — `refactor(cartoes): sai o resumo, os vencimentos e o gráfico antigos`.

### Task 6: Jornada e Atlas

**Files:**
- Modify: `docs/JORNADAS.md` (jornada de Cartões: o fluxograma da lista, a linha "Lista: pilha e grade", a ponte nova lista → detalhe com `?editar=1`, o "Já paguei" na lista, a saída do Resumo e dos Vencimentos do telefone), `docs/atlas/template.html` (a mesma jornada e a data da capa)
- Run: `python3 docs/atlas/build.py`

- [ ] **Step 1:** atualizar os dois arquivos; ids de nó do Mermaid sem palavra reservada; `%%{init}%%` mantido.
- [ ] **Step 2:** `python3 docs/atlas/build.py` sem erro.
- [ ] **Step 3: Commit** — `docs(jornadas): a lista de cartões em três painéis`. O Atlas publicado fica para o dono republicar.
