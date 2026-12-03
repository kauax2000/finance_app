# Cartões · hover "Ver fatura ›" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On hover and keyboard focus of a linked card in the "Seus cartões" grid, swap the top-right "final NNNN" for "Ver fatura ›".

**Architecture:** In `CartaoDaGrade`, the top-right label becomes a one-cell grid holding two stacked spans: the "final" span and an `aria-hidden` "Ver fatura ›" span. The `Card` gains `group`; `group-hover:` / `group-focus-visible:` / `group-active:` cross-fade the two. Only the linked branch renders the swap; the guest (`somenteLeitura`) keeps the plain "final".

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Heroicons, Vitest (node env, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-03-cartoes-hover-ver-fatura-design.md` (mockup: `docs/design/cartoes/hover-opcoes.html`, option B).

## Global Constraints

- Mirror the sibling hover chevron (`src/components/categories/expense-category-card.tsx:157`, `src/components/subscriptions/subscription-card.tsx:76`): `group` on the `Card`, `transition-[opacity,translate,color] duration-(--duration-fast)`, `ChevronRightIcon` from `@heroicons/react/16/solid` at `size-4`.
- "Ver fatura ›" span: `aria-hidden="true"`, `text-foreground`, starts `opacity-0 -translate-x-1`; on hover/focus-visible/active → `opacity-100 translate-x-0`. The "final" span → `opacity-0` on the same states.
- Both spans share one grid cell (`grid` on the wrapper, `[grid-area:1/1]` on each child, right-aligned) so the row width does not jump.
- `nomeDoLink` is unchanged. No new CSS in `globals.css`. No hex literals.
- Never stage or commit the owner's WIP files: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`. Stage by explicit path. Never `git stash`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No E2E.

## Review Focus

- Guest card (`somenteLeitura`) must not contain "Ver fatura".
- Inactive linked card still gets the swap.
- Keyboard focus on the link shows "Ver fatura ›" (`group-focus-visible:`), not only the mouse.
- The "final NNNN" text still renders in the markup (visible at rest, and on touch, where `group-hover` never fires).

---

### Task 1: The swap in `CartaoDaGrade`

**Files:**
- Modify: `src/components/credit-cards/cartao-da-grade.tsx` (`CartaoDaGrade`: the top row inside `conteudo`, and the linked `<Card>`'s `className`)
- Test: `src/components/credit-cards/cartao-da-grade.test.ts` (`describe("CartaoDaGrade")`, reuse its `grade(item, somenteLeitura?)` and `nubank` helpers)

- [ ] **Step 1: Write the failing test**

```ts
it("no cursor e no foco, o final dá lugar a \"Ver fatura ›\"; o convidado não tem", () => {
    const html = grade(nubank)
    expect(html).toMatch(/<a[^>]*class="[^"]*\bgroup\b/)
    expect(html).toMatch(/aria-hidden="true"[^>]*>Ver fatura/)
    expect(html).toContain("group-hover:opacity-100")
    expect(html).toContain("group-focus-visible:opacity-100")
    expect(html).toContain("final 4821")
    expect(grade(nubank, true)).not.toContain("Ver fatura")
})
```

(Adjust `final 4821` to the `last_four` of the `nubank` fixture in that file.)

- [ ] **Step 2:** `npx vitest run src/components/credit-cards/cartao-da-grade.test.ts` → the new test FAILS.
- [ ] **Step 3: Implement.** Pass a `link` flag (or branch on `somenteLeitura`) so the top-right label is the swap only for the linked card; add `group` to the linked `Card` `className`; build the two-span grid per Global Constraints. Update the `CartaoDaGrade` JSDoc with one line about the swap.
- [ ] **Step 4:** Re-run → PASS. Then `npx vitest run src/components/credit-cards/`.
- [ ] **Step 5:** `npx tsc --noEmit && npx eslint src/components/credit-cards/cartao-da-grade.tsx src/components/credit-cards/cartao-da-grade.test.ts && npm run ds:audit -- src/components/credit-cards/cartao-da-grade.tsx` → clean.
- [ ] **Step 6: Commit** (explicit paths): `feat(cartoes): "Ver fatura ›" no hover do cartão da grade`.
