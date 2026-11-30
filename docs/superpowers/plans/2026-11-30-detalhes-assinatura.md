# Detalhes da assinatura como ficha completa · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A seção "Detalhes" da folha da assinatura vira a ficha da opção E: Frequência,
Pagamento (com a fatura aberta), Categoria (com o gasto do mês e a barra do limite) e
Observação, sempre à vista, com "Adicionar…" abrindo o Editar; os chips e a legenda do topo saem.

**Architecture:** O corpo (`SubscriptionDetailBody`) continua puro e recebe dois dados novos
por prop, no formato de `cobrancas` (`valor | "lendo" | "erro"`). Quem lê é a folha, por um
hook novo que reusa as consultas da tela da categoria e da tela Cartões. A conta do mês da
categoria sai da página da categoria para `lib/`, e as duas telas a dividem.

**Tech Stack:** React, TanStack Query, Next `Link`, `Item`/`ColorTile`/`Progress`/`Skeleton` do
design system, Vitest (`renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-11-30-detalhes-assinatura-design.md`
Mockup: `docs/design/assinaturas/detalhes-da-assinatura.html` (opção E).

## Global Constraints

- Ordem das linhas: Frequência, Pagamento, Categoria, Observação. A seção aparece sempre.
- Cada linha: `Item variant="flush" size="sm" className="px-4"`, mídia de 36, `ItemTitle` em
  cima e `ItemDescription` embaixo (par de identidade, sem `gap`). Link: `interactive asChild`
  + `Link` + `ItemChevron`; "Adicionar…": `interactive asChild` + `<button type="button"
  onClick={onEditar}>` + `ItemChevron`.
- Textos fixos: "Começou em <mês de ano>" (`formatTransactionMonthYearPtBr(start_date)`),
  "Crédito · Fatura atual · Fecha dia <closing_day> · <currencyBRL(total)>", "Cartão não
  encontrado" / "Crédito", "Forma de pagamento" (receita: "Recebe por"), "<currencyBRL(lancado)>
  de <currencyBRL(limite)>", "<currencyBRL(lancado)> no mês", "<currencyBRL(lancado)> recebido no
  mês", "Adicionar categoria", "Observação", "Adicionar observação".
- Barra só em despesa com limite: `Progress size="sm" value={lancado} max={limite}
  bands={BUDGET_BANDS}` (`lib/budget-bands`), sob a descrição.
- Ícones de 20 (`@heroicons/react/20/solid`): `ArrowPathIcon`, `CreditCardIcon`,
  `BanknotesIcon`, `PencilSquareIcon`, `PlusIcon`.
- O topo fica ladrilho, nome e valor: a `Caption` da frequência e os dois `Badge` saem.
- Nenhuma cor ou medida crua (`npm run ds:audit`); raio pela escala (`rounded-row`).
- Não fazer `git add` de `CLAUDE.md`, `src/components/ui/top-bar.tsx`,
  `graphify-out/graph.json`, `docs/design/painel/*`, nem dos arquivos de gráfico ainda não
  commitados (`src/components/ui/chart.tsx`, `chart-versions.test.ts`,
  `subscription-charges-chart*`, `AGENTS.md` só nas linhas desta mudança: use `git add -p`).
- O dev usa o banco de produção: nenhum teste ou conferência grava dados.

## Review Focus

- Despesa sem limite: "R$ X no mês" e nenhuma barra (`role="progressbar"` ausente).
- Receita com categoria: "recebido no mês", sem barra mesmo se houver orçamento.
- Assinatura sem categoria e sem nota: as duas linhas "Adicionar…" são `<button>`, não links.
- Cartão que sumiu: "Cartão não encontrado" com link para `creditCardsHref`, sem fatura.
- Dado lendo/erro: a descrição vira `Skeleton` (lendo) ou cai no texto sem o dado (erro),
  sem mensagem de erro.

---

### Task 1: `ItemMedia` ganha o ladrilho quadrado e o tracejado

**Files:**
- Modify: `src/components/ui/item.tsx` (cva de `ItemMedia`, ~l.205-260)
- Modify: `src/components/ui/item-versions.test.ts`
- Modify: a página de docs do `Item` em `src/app/designsystem/docs/` (achar por `ItemMedia`)
- Modify: `AGENTS.md` (bullet do `Item`), `docs/design/HISTORICO-DESIGN-SYSTEM.md` (rodada nova)

**Interfaces:**
- Produces: `<ItemMedia variant="square">` (36 × 36, `rounded-row`, `bg-muted`,
  `text-muted-foreground`, svg `size-5`) e `<ItemMedia variant="square" dashed>` (sem fundo,
  `border border-dashed border-border`, mesma caixa). `dashed` só vale com `square`.

- [ ] **Step 1: Teste que falha** em `item-versions.test.ts`: renderiza `ItemMedia
  variant="square"` e confere `size-9`, `rounded-row`, `bg-muted`; com `dashed`, confere
  `border-dashed` e ausência de `bg-muted`.
- [ ] **Step 2:** `npx vitest run src/components/ui/item-versions.test.ts` → os novos falham.
- [ ] **Step 3:** Implementar no cva (`variant.square` + `compoundVariants` para `dashed`) e o
  prop `dashed?: boolean` (`data-dashed`). Na página de docs, um exemplo das duas formas numa
  lista. Bullet no `AGENTS.md` (seção `Item`) e a rodada no histórico.
- [ ] **Step 4:** `npx vitest run src/components/ui/item-versions.test.ts src/app/designsystem && npm run ds:docs-map && npm run ds:audit -- src/components/ui/item.tsx` → verde.
- [ ] **Step 5: Commit** `feat(ds): ItemMedia ganha o ladrilho quadrado e o tracejado`.

### Task 2: A conta do mês da categoria vai para `lib/`, e o hook da folha

**Files:**
- Create: `src/lib/category-month-total.ts` + `src/lib/category-month-total.test.ts`
- Modify: `src/app/(app)/categories/[categoryId]/page-client.tsx` (~l.476-495, o `mes`)
- Create: `src/components/subscriptions/use-contexto-da-assinatura.ts`

**Interfaces:**
- Produces:
  - `totalDaCategoriaNoMes(args: { tipo: "income" | "expense"; categoryId: string; yearMonth: string; hojeYmd: string; transactions; installmentPlans; subscriptions; creditCards }): { lancado: number; previsto: number }` — o corpo é o `useMemo` de hoje da página (despesa: `buildCategoryCommitmentsForMonth`; receita: `receitasDoMesPorCategoria`), movido sem mudar a conta.
  - `type Lendo<T> = T | "lendo" | "erro"`, `type GastoDaCategoria = { lancado: number; limite: number | null }`, `type FaturaDoCartao = { total: number }` (exportados do hook).
  - `useContextoDaAssinatura(s: WorkspaceSubscriptionListRow | null, open: boolean, hojeYmd: string): { gasto: Lendo<GastoDaCategoria> | null; fatura: Lendo<FaturaDoCartao> | null }` — `gasto` é `null` sem categoria; `fatura` é `null` fora do cartão ou com o cartão sumido.
  - Gasto: `useCategoryDetailBundleQuery({ workspaceId, userId, categoryId, yearMonth: hojeYmd.slice(0,7), enabled: open && Boolean(s?.category) })` e `totalDaCategoriaNoMes` sobre o bundle; `limite` = `Number(bundle.budget.amount)` só em despesa.
  - Fatura: `useCreditCardsPageBundle(workspaceId, open && cartão)`; o cartão de `bundle.cards`, e `total` = `buildCardCycleSnapshot(card, ccTransactions, new Date(), { installmentPlans }).committedOpenTotal` (a mesma conta da tela Cartões).
  - `workspaceId`/`userId` como a tela Cartões os pega (`useWorkspace`, `useAuth`).

- [ ] **Step 1: Teste que falha** em `category-month-total.test.ts`: uma despesa de 40 no mês
  na categoria e uma de 10 em outra → `{ lancado: 40, previsto: 0 }`; uma receita de 1800 →
  `lancado: 1800` com `tipo: "income"`; mês sem lançamento → `{ lancado: 0, previsto: 0 }`.
- [ ] **Step 2:** `npx vitest run src/lib/category-month-total.test.ts` → falha (módulo não existe).
- [ ] **Step 3:** Criar a função, trocar o `useMemo` da página para chamá-la, criar o hook.
- [ ] **Step 4:** `npx vitest run src/lib/category-month-total.test.ts "src/app/(app)/categories" && npx tsc --noEmit` → verde (o tsc pode listar só `.next/`).
- [ ] **Step 5: Commit** `refactor(categorias): a conta do mês mora em lib, e a assinatura a lê`.

### Task 3: A ficha em Detalhes, o topo sem chips, a jornada

**Files:**
- Modify: `src/components/subscriptions/subscription-detail-body.tsx` (topo ~l.190-240; Detalhes ~l.336-380; o `Linha` e `temDetalhes` saem se ficarem sem uso)
- Modify: `src/components/subscriptions/subscription-detail-sheet.tsx` (chama o hook, passa as props)
- Test: `src/components/subscriptions/subscription-detail-sheet.test.ts`
- Modify: `docs/JORNADAS.md` §8, `docs/atlas/template.html`, gerar `docs/atlas/atlas-jornadas.html`

**Interfaces:**
- Consumes: `ItemMedia variant="square" dashed` (Task 1); `Lendo`, `GastoDaCategoria`,
  `FaturaDoCartao`, `useContextoDaAssinatura` (Task 2).
- Produces: `SubscriptionDetailBodyProps` ganha `gastoDaCategoria?: Lendo<GastoDaCategoria> | null`
  e `faturaDoCartao?: Lendo<FaturaDoCartao> | null` (ausente = `null`).
- A mídia: Frequência, forma e Observação com nota = `ItemMedia variant="square"`; Categoria =
  `ColorTile size="lg"` com o ícone (o `tile` de hoje); "Adicionar…" = `square dashed` com `PlusIcon`.

- [ ] **Step 1: Testes que falham**, num `describe("SubscriptionDetailBody — detalhes")`
  (o `render` do arquivo ganha as duas props):

```ts
it("frequência e início", () => {
    expect(render().texto).toContain("Começou em março de 2024")
})
it("cartão com a fatura aberta, levando ao cartão", () => {
    const { html, texto } = render({}, [], [{ ...NUBANK, closing_day: 3 } as CreditCard], { fatura: { total: 1840.22 } })
    expect(texto).toContain("Crédito · Fatura atual · Fecha dia 3 · R$ 1.840,22")
    expect(html).toMatch(/href="\/credit-cards\/c1"/)
})
it("fatura com erro: só Crédito", () => {
    expect(render({}, [], [NUBANK], { fatura: "erro" }).texto).not.toContain("Fatura atual")
})
it("cartão que sumiu", () => {
    const { html, texto } = render({}, [], [])
    expect(texto).toContain("Cartão não encontrado")
    expect(html).toContain('href="/credit-cards"')
})
it("fora do cartão: a forma, sem link", () => {
    const { texto } = render({ payment_method: "pix", payment_credit_card_id: null })
    expect(texto).toContain("Forma de pagamento")
})
it("despesa com limite: de, com barra", () => {
    const { html, texto } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: { lancado: 412, limite: 600 } })
    expect(texto).toContain("R$ 412,00 de R$ 600,00")
    expect(html).toContain('role="progressbar"')
})
it("despesa sem limite: no mês, sem barra", () => {
    const { html, texto } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: { lancado: 412, limite: null } })
    expect(texto).toContain("R$ 412,00 no mês")
    expect(html).not.toContain('role="progressbar"')
})
it("receita: recebido no mês, sem barra", () => {
    const { html, texto } = render({ kind: "income", category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: { lancado: 1800, limite: 600 } })
    expect(texto).toContain("Recebe por")
    expect(texto).toContain("R$ 1.800,00 recebido no mês")
    expect(html).not.toContain('role="progressbar"')
})
it("sem categoria e sem nota: dois botões de adicionar", () => {
    const { html } = render()
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Adicionar categoria/)
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Adicionar observação/)
})
it("lendo: esqueleto no lugar do gasto", () => {
    const { html } = render({ category_id: "k1", category: KAUA }, [], [NUBANK], { gasto: "lendo" })
    expect(html).toContain('data-slot="skeleton"')
})
it("o topo sem chips nem legenda", () => {
    expect(render().texto).not.toContain(" · desde ")
    expect(render().texto).not.toContain("Sem categoria")
})
```

  Ajustar ou tirar os testes do `describe("… — topo")` que conferem os chips e a legenda.
  (A receita fora do cartão: use `payment_method: "pix"` no teste de "Recebe por" se o
  fixture de cartão o impedir.)
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-detail-sheet.test.ts` → os novos falham.
- [ ] **Step 3:** Implementar no corpo e ligar o hook na folha. O cartão com fatura `"lendo"`
  mostra `Crédito · ` e um `Skeleton shape="text"`; com `"erro"` ou `null`, só "Crédito".
- [ ] **Step 4:** `npx vitest run src/components/subscriptions && npx tsc --noEmit && npx eslint src/components/subscriptions && npm run ds:audit -- src/components/subscriptions/subscription-detail-body.tsx` → verde.
- [ ] **Step 5: Jornada.** `docs/JORNADAS.md` §8 (Assinaturas): no fluxograma do detalhe, duas
  arestas novas do detalhe para o Editar ("Adicionar categoria", "Adicionar observação"); na
  tabela de regras, a linha delas. `docs/atlas/template.html`: o mesmo em "Como funciona" da
  jornada de Assinaturas e a data da capa. Depois `python3 docs/atlas/build.py`.
- [ ] **Step 6: Commit** `feat(assinaturas): Detalhes vira a ficha completa, com contexto em cada linha`
  (inclui a spec, o plano e o mockup `docs/design/assinaturas/detalhes-da-assinatura.html`).
