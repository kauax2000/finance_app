# Cartões · cor nos painéis (2B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the three "Todos os cartões" panels a vivid, fixed-colour tile each (Pagar âmbar, Limite azul, Gasto violeta), with the Gasto mini chart in violet.

**Architecture:** `StatCardIcon` gains `tint: "tonal" | "vivid"` (the vivid path reuses `@utility tile-vivid`, exactly like `ColorTile`). `cartoes-paineis.tsx` drops its state-driven `TOM_LADRILHO` and passes a fixed palette colour with `tint="vivid"` to each panel's tile; the Gasto `ChartBars` paints with `tileVividColor(violeta)`.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest (node env, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-03-cartoes-paineis-cor-design.md` (mockup: `docs/design/cartoes/paineis-cor-opcao2.html`, version 2B).

## Global Constraints

- Colours come from `TILE_PALETTE` (`src/lib/tile-palette.ts`) by name: `"âmbar"`, `"azul"`, `"violeta"`. No `#hex` literal in a component file.
- The vivid tile is `tile-vivid bg-(--tile-surface) text-(--tile-ink)` with `--tile-color` set inline — the same recipe `ColorTile tint="vivid"` uses. No new CSS in `globals.css`.
- `tint` default is `"tonal"`; existing callers (`destaques-do-mes.tsx`, the DS docs) must render byte-identical.
- Never stage or commit the owner's WIP files: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`. Stage files by explicit path only. Never `git stash`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Checks per task: `npx tsc --noEmit`, `npx vitest run <the task's test files>`, `npm run ds:audit -- <touched files>`. No E2E.

## Review Focus

- `tint="vivid"` without `color` → must fall back to the stat tone (`bg-(--stat-tile)`), never an unset `--tile-color`.
- Pagar overdue → tile stays âmbar, but the alert icon and the destructive text/number still render.
- Pagar with no bill ("Em dia") → âmbar tile with the check icon, still no button.
- Gasto with no months → no chart rendered, tile still violet.
- Light theme: vivid tile ink comes from `--identity-foreground` (already measured by `scripts/tile-contrast.mjs`); nothing to add, but do not override `--tile-ink`.

---

### Task 1: `StatCardIcon tint`

**Files:**
- Modify: `src/components/ui/stat-card.tsx:134-176` (`StatCardIcon`)
- Test: `src/components/ui/stat-card-versions.test.ts` (describe "StatCardIcon lg com cor e StatCardLabel plain")
- Modify: `src/app/designsystem/docs/stat-card.tsx` (the "O ladrilho em cima" `DocSection` and the "Peças" `PropsTable` row)

**Interfaces:**
- Produces: `StatCardIcon` prop `tint?: "tonal" | "vivid"` (default `"tonal"`), effective only with `color`.

- [ ] **Step 1: Write the failing tests** in the existing describe:

```ts
it("tint vivid com cor vira o ColorTile vivo naquele matiz", () => {
  const out = renderToStaticMarkup(h(StatCardIcon, { size: "lg", color: "#F5CB70", tint: "vivid" }, "i"))
  expect(out).toContain("tile-vivid")
  expect(out).not.toContain("tile-tonal")
  expect(out).toMatch(/--tile-color:\s*#F5CB70/)
})

it("tint vivid sem cor segue o tom do cartão", () => {
  const out = renderToStaticMarkup(h(StatCardIcon, { size: "lg", tint: "vivid" }, "i"))
  expect(out).toContain("bg-(--stat-tile)")
  expect(out).not.toContain("tile-vivid")
})
```

- [ ] **Step 2:** `npx vitest run src/components/ui/stat-card-versions.test.ts` → the two new tests FAIL.
- [ ] **Step 3:** Add `tint` to `StatCardIcon`: with `cor`, class `tile-vivid` when `tint === "vivid"`, else `tile-tonal`; rest unchanged. Update its JSDoc.
- [ ] **Step 4:** Re-run → all PASS.
- [ ] **Step 5: Docs.** In `src/app/designsystem/docs/stat-card.tsx`: add a second preview row (or a `DocSection`) showing the same three cards with `tint="vivid"` (âmbar/azul/violeta, `CalendarIcon`/`CreditCardIcon`/`ChartBarIcon`, labels Pagar/Limite/Gasto) and say when to use it (a row that wants the "pop" of Categorias); update the "Peças" row type to `{ size?: "sm" | "lg"; color?: string | null; tint?: "tonal" | "vivid" }` and its description. Follow the page's existing patterns (`corDaPaleta`).
- [ ] **Step 6:** `npx tsc --noEmit && npx vitest run src/components/ui/stat-card-versions.test.ts src/app/designsystem && npm run ds:audit -- src/components/ui/stat-card.tsx src/app/designsystem/docs/stat-card.tsx` → clean.
- [ ] **Step 7: Commit** (explicit paths only): `feat(stat-card): StatCardIcon tint="vivid"`.

### Task 2: The three panels in colour

**Files:**
- Modify: `src/components/credit-cards/cartoes-paineis.tsx` (`TOM_LADRILHO`, `Ladrilho`, `PainelPagar` state block, the three `<Ladrilho>` uses, `CONFIG_GASTO`, `selectedColor`)
- Test: `src/components/credit-cards/cartoes-paineis.test.ts`

**Interfaces:**
- Consumes: `StatCardIcon` `color` + `tint="vivid"` (Task 1); `TILE_PALETTE`, `tileVividColor` from `@/lib/tile-palette`.

- [ ] **Step 1: Update the tests.**
  - The four `PainelPagar` state tests (`longe do vencimento`, `vence em até 4 dias`, `vencida`, `sem fatura`): replace the `--*-muted` tile assertions with `expect(html).toContain("tile-vivid")` and `expect(html).toMatch(/--tile-color:\s*#F5CB70/)`; keep every icon (`data-icon`), text-tone (`text-warning-muted-foreground`, `text-destructive`) and button assertion.
  - `PainelLimite` "sem limite: o traço sai pelo MoneyDisplay e há ladrilho": add `--tile-color:\s*#6EE2FF` and `tile-vivid`.
  - `PainelGasto` "sem botão e sem vão": add `--tile-color:\s*#D0C4FF` and `tile-vivid`.
- [ ] **Step 2:** `npx vitest run src/components/credit-cards/cartoes-paineis.test.ts` → updated tests FAIL.
- [ ] **Step 3: Implement.**
  - Delete `TOM_LADRILHO` and `tomLadrilho`; `Ladrilho` becomes `({ cor, children }: { cor: "âmbar" | "azul" | "violeta"; children })` rendering `<StatCardIcon size="lg" color={hex} tint="vivid">`, `hex` from `TILE_PALETTE` by `nome`.
  - Pagar `cor="âmbar"`, Limite `"azul"`, Gasto `"violeta"`. Pagar keeps choosing the icon and `tom` (text) by state.
  - `CONFIG_GASTO.valor.color` → `color-mix(in oklab, ${tileVividColor(violeta)} 35%, transparent)`; `selectedColor` → `tileVividColor(violeta)`.
- [ ] **Step 4:** Re-run the test file → PASS.
- [ ] **Step 5:** `npx tsc --noEmit && npm run lint && npm run ds:audit -- src/components/credit-cards/cartoes-paineis.tsx` → clean.
- [ ] **Step 6: Commit** (explicit paths): `feat(cartoes): painéis com ladrilho vivo âmbar, azul e violeta`.
- [ ] **Step 7:** `graphify update .` only if `graphify-out/graph.json` exists **and** is not owner-modified — it is owner-modified today, so skip and note it.
