# Cartões · ficha numa barra só (D) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the bottom of the Cartões grid card (`Ficha`) with one `LimitBar` whose legend lists each segment with its value, and teach `LimitBar` to draw a card with no limit.

**Architecture:** Task 1 extends the design-system atom `LimitBar` (`limite: number | null`, `legend: boolean | "values"`, `labels`) plus its skeleton, docs page and tests; callers that pass none of the new props render byte-identical. Task 2 rewrites `Ficha` in `cartao-da-grade.tsx` to a single `<LimitBar size="sm" legend="values" labels=…>` and updates the page skeleton.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest (node env, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-03-cartoes-ficha-uma-barra-design.md` (mockup: `docs/design/cartoes/ficha-opcoes.html`, option D).

## Global Constraints

- Tokens only, no hex literals; nothing added to `src/app/globals.css`.
- Never touch `src/components/ui/chart.tsx` or `src/components/ui/chart-versions.test.ts`.
- Never stage or commit the owner's WIP files: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`. Stage by explicit path. Never `git stash`.
- Money is `currencyBRL` in a `nums` span. Copy (pt-BR) verbatim: "em aberto", "sem limite cadastrado", "Nada em aberto", "A pagar", "Aberta · fecha DD/MM", "Parcelas futuras".
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No E2E.

## Review Focus

- Existing callers (`cartoes-paineis.tsx`, `credit-card-resumo.tsx`, detail skeleton) pass none of the new props and must render exactly as before.
- `limite={null}` with all segments zero: empty track, "Nada em aberto", no legend rows, no division by zero (no `NaN%` width).
- Over-limit card (`disponivel < 0`) still shows "R$ X acima do limite" with the values legend.
- Guest card (`somenteLeitura`) keeps its current markup (no `LimitBar`).
- Selo tone colours only the selo text in the "A pagar" row: `vermelho` → `text-destructive`, `ambar` → `text-warning-muted-foreground`, `neutro`/`verde` → muted.

---

### Task 1: `LimitBar` without limit and with a values legend

**Files:**
- Modify: `src/components/ui/limit-bar.tsx`
- Test: `src/components/ui/limit-bar-versions.test.ts` (reuse `html()`, `NUBANK`, `espacos`)
- Modify: `src/app/designsystem/docs/limit-bar.tsx` (two new examples: "Sem limite" and "Legenda com valores"; PropsTable rows for `limite`, `legend`, `labels`)

**Interfaces:**
- Produces: `LimitBar` props `limite: number | null`; `legend?: boolean | "values"` (default `true`); `labels?: Partial<Record<keyof LimitBarSegments, React.ReactNode>>`. Legend row slot `data-slot="limit-bar-legend-row"`. `LimitBarSkeleton` prop `legend?: boolean | "values"` (`"values"` draws three text rows).

- [ ] **Step 1: Write the failing tests** (in the existing describe):

```ts
it("sem limite: o trilho é a soma, o texto diz em aberto e sem limite cadastrado", () => {
  const out = html({ limite: null, segments: { fechada: 10816.28, aberta: 6646.27, parcelas: 0 } })
  expect(out).toContain("R$ 17.462,55 em aberto")
  expect(out).toContain("sem limite cadastrado")
  expect(out).not.toContain("disponível")
  expect(out).toMatch(/limit-bar-fechada"[^>]*width:\s*61\.9%/)
})

it("sem limite e sem nada em aberto: trilho vazio e Nada em aberto", () => {
  const out = html({ limite: null, segments: { fechada: 0, aberta: 0, parcelas: 0 }, legend: "values" })
  expect(out).toContain("Nada em aberto")
  expect(out).not.toContain("NaN")
  expect(out).not.toContain("limit-bar-legend-row")
})

it("legend=values: uma linha por trecho não zerado, com o valor; labels troca o rótulo", () => {
  const out = html({ legend: "values", labels: { fechada: "A pagar · vence em 7 dias" }, segments: { fechada: 1200, aberta: 640, parcelas: 0 } })
  expect(out.match(/limit-bar-legend-row/g)).toHaveLength(2)
  expect(out).toContain("A pagar · vence em 7 dias")
  expect(out).toContain("R$ 1.200,00")
  expect(out).toContain("R$ 640,00")
  expect(out).not.toContain("parcelas")
})
```

- [ ] **Step 2:** `npx vitest run src/components/ui/limit-bar-versions.test.ts` → the three new tests FAIL.
- [ ] **Step 3: Implement** in `limit-bar.tsx`:
  - With `limite === null`: the track base is `fechada + aberta + parcelas` (`larguraDosTrechos(segments, soma)`; soma 0 → all widths 0); the text row is "`{currencyBRL(soma)} em aberto`" left (foreground) and "sem limite cadastrado" right (muted), or "Nada em aberto" alone when soma is 0. The `aria-label` text follows the same wording ("{nome}: R$ X em aberto, sem limite cadastrado. Fechada a pagar …").
  - `legend="values"`: an `aria-hidden` list, one row per segment with value > 0: the existing swatch (`TINTAS[k]`), the label (`labels[k] ?? capitalised NOMES[k]`), and the value right-aligned (`nums`); the `parcelas` row in the muted ink. `legend={true}` keeps today's chip list unchanged.
  - Update the top JSDoc (two lines) and the `LimitBarSkeleton` for `legend="values"`.
- [ ] **Step 4:** Re-run → all PASS (old tests unchanged).
- [ ] **Step 5: Docs.** Add the two examples and the PropsTable rows to `src/app/designsystem/docs/limit-bar.tsx`, following that page's existing pattern. Then `npm run ds:docs-map`.
- [ ] **Step 6:** `npx tsc --noEmit && npx vitest run src/components/ui/limit-bar-versions.test.ts src/app/designsystem src/components/credit-cards && npm run lint && npm run ds:audit -- src/components/ui/limit-bar.tsx src/app/designsystem/docs/limit-bar.tsx` → clean.
- [ ] **Step 7: Commit** (explicit paths, include `src/app/designsystem/docs-map.ts` if regenerated): `feat(limit-bar): sem limite e legenda com valores`.

### Task 2: The `Ficha` as one bar

**Files:**
- Modify: `src/components/credit-cards/cartao-da-grade.tsx` (`Ficha`)
- Modify: `src/components/credit-cards/credit-cards-page-skeleton.tsx` (the grid card's ficha bones)
- Test: `src/components/credit-cards/cartao-da-grade.test.ts` (replace the tests "a pagar: valor grande com o selo; fatura aberta numa linha…", "sem limite: não cadastrado, sem barra" and "cartão sem limite não tem a barra"; keep `nomeDoLink`'s test unchanged)

**Interfaces:**
- Consumes (Task 1): `LimitBar` `limite: number | null`, `legend="values"`, `labels`; `LimitBarSkeleton legend="values"`.

- [ ] **Step 1: Write the failing tests** (fixture `nubank` has `limite` with segments 2184.3 / 1150 / 760 and selo `vence em 3 dias`, tom `ambar`):

```ts
it("a ficha é uma barra só: disponível e uma linha por trecho com valor", () => {
    const out = grade(nubank)
    expect(out.match(/data-slot="limit-bar"/g)).toHaveLength(1)
    expect(out).toContain("R$ 3.905,70 disponível")
    expect(out.match(/limit-bar-legend-row/g)).toHaveLength(3)
    expect(out).toMatch(/A pagar ·[\s\S]*vence em 3 dias/)
    expect(out).toMatch(/text-warning-muted-foreground[^>]*>vence em 3 dias/)
    expect(out).toMatch(/Aberta · fecha \d{2}\/\d{2}/)
    expect(out).toContain("Parcelas futuras")
    expect(out).not.toContain('data-slot="badge"')
})

it("sem limite: a barra é o em aberto, sem parcelas e sem botão", () => {
    const out = grade({ ...nubank, limite: null })
    expect(out).toContain("sem limite cadastrado")
    expect(out).toContain("em aberto")
    expect(out).not.toContain("Parcelas futuras")
    expect(out).not.toMatch(/<button/)
})

it("fatura vencida: o selo do rótulo vai ao vermelho", () => {
    const out = grade({ ...nubank, principal: { ...nubank.principal, selo: { texto: "vencida", tom: "vermelho" } } })
    expect(out).toMatch(/text-destructive[^>]*>vencida/)
})
```

- [ ] **Step 2:** `npx vitest run src/components/credit-cards/cartao-da-grade.test.ts` → new tests FAIL.
- [ ] **Step 3: Implement `Ficha({ item })`** as one `<LimitBar size="sm" legend="values" …>`:
  - Segments: `limite?.segmentos` when there is a limit; else `{ fechada: soma de faturas[].amount_estimated (≥0), aberta: item.aberta, parcelas: 0 }`. `limite={limite?.limite ?? null}`, `disponivel={limite?.disponivel ?? 0}`, `aria-label={`Limite do cartão ${card.name}`}`.
  - `labels.fechada`: "A pagar" plus, when `principal.selo`, " · " and a span with the selo text in the tone class (`vermelho` → `text-destructive`, `ambar` → `text-warning-muted-foreground`, otherwise `text-muted-foreground`). `labels.aberta`: `Aberta · fecha ${fechaEm(item)}`. `labels.parcelas`: "Parcelas futuras".
  - Remove the old "A pagar" block, its `Badge` and the separate limit row; drop now-unused imports. Keep `TOM_DO_SELO` (exported, used elsewhere) and the guest branch untouched.
- [ ] **Step 4:** In `credit-cards-page-skeleton.tsx`, the grid card bones below the face become `<LimitBarSkeleton legend="values" group={false} />` (drop the "A pagar" title/pill/value bones).
- [ ] **Step 5:** Re-run → PASS; `npx vitest run src/components/credit-cards/`.
- [ ] **Step 6:** `npx tsc --noEmit && npm run lint && npm run ds:audit -- src/components/credit-cards/cartao-da-grade.tsx src/components/credit-cards/credit-cards-page-skeleton.tsx` → clean.
- [ ] **Step 7: Commit** (explicit paths): `feat(cartoes): a ficha do cartão da grade numa barra só`.
