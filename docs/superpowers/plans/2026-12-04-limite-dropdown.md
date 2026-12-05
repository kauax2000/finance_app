# O menu "Cadastrar limite": ladrilho e final — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O menu "Cadastrar limite" do `PainelLimite` ganha o título "Qual cartão?", e cada linha o ladrilho do cartão, o nome e "final NNNN", abrindo alinhado à direita.

**Architecture:** Só o ramo de dois ou mais cartões de `PainelLimite` (`src/components/credit-cards/cartoes-paineis.tsx`) muda, com peças que já existem: `DropdownMenuHeader`, `DropdownMenuItem description`, `CartaoLadrilho`.

**Tech Stack:** React 19, Next 16, Tailwind v4, Radix DropdownMenu, vitest (regex no fonte com `lerFonte`/`semComentarios` de `@/test/fonte`).

**Spec:** `docs/superpowers/specs/2026-12-04-limite-dropdown-design.md`

## Global Constraints

- Título exato: "Qual cartão?", por `DropdownMenuHeader title=` (como `src/components/layout/menu-de-ordem.tsx`).
- Descrição da linha exata: `final ${card.last_four}`, pela prop `description` do `DropdownMenuItem`.
- Ladrilho: `CartaoLadrilho size="xs"` com `cartaoId={c.card.id}` e `cartoes` = todos os cartões de `lista` (`lista.map((x) => x.card)`).
- `DropdownMenuContent align="end" size="lg"`.
- O destino da linha não muda: `<Link href={editar(c.card.id)}>`. Um cartão só continua o link direto.
- Nada em `src/components/ui/`.
- Arquivos do dono que não se tocam nem se commitam: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`.
- `git add` só por caminho explícito; sem push; commit termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Nome longo ("Bradesco Visa Infinity") no menu `lg`: não quebra feio nem empurra o ladrilho; o "final" fica na segunda linha.
2. O `asChild` com `<Link>`: o ladrilho e o nome ficam dentro do link (a linha inteira clica), e a `description` não duplica o nome acessível de forma estranha.
3. A cor do ladrilho bate com a do mesmo cartão na grade e no detalhe (mesma lista de `cartoes`, com inativos incluídos).
4. Menu abrindo pela ponta direita não sai da tela no telefone (o `collisionPadding` do componente já cuida; conferir no navegador).
5. O ramo de um cartão (link direto) continua igual.

---

### Task 1: Título, ladrilho e final no menu

**Files:**
- Modify: `src/components/credit-cards/cartoes-paineis.tsx` (ramo `DropdownMenu` do `PainelLimite`, ~linhas 234-247; imports)
- Test: `src/components/credit-cards/cartoes-paineis.test.ts`

**Interfaces:**
- Consumes: `CartaoLadrilho({ cartaoId, cartoes, size })` de `@/components/credit-cards/cartao-ladrilho`; `DropdownMenuHeader({ title })` de `@/components/ui/dropdown-menu`.
- Produces: nada exportado.

- [ ] **Step 1: Write the failing test** (no `describe` do painel Limite, junto de "sem limite com dois cartões")

```ts
it("o menu de cadastrar limite nomeia a escolha e mostra ladrilho e final", () => {
    const src = semComentarios(lerFonte("src/components/credit-cards/cartoes-paineis.tsx"))
    expect(src).toContain('<DropdownMenuHeader title="Qual cartão?"')
    expect(src).toMatch(/<CartaoLadrilho[^>]*size="xs"/)
    expect(src).toMatch(/description=\{`final \$\{c\.card\.last_four\}`\}/)
    expect(src).toMatch(/<DropdownMenuContent align="end" size="lg"/)
})
```

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/components/credit-cards/cartoes-paineis.test.ts`

- [ ] **Step 3: Implement** em `cartoes-paineis.tsx` conforme as Global Constraints. O filho do `Link` é o `CartaoLadrilho` e o nome; o respiro entre eles é o `gap` que a linha do menu já dá (sem `mr-*`).

- [ ] **Step 4: Run, expect PASS** — `npx vitest run src/components/credit-cards && npx tsc --noEmit && npx eslint src/components/credit-cards/cartoes-paineis.tsx && npm run ds:audit -- src/components/credit-cards/cartoes-paineis.tsx`

- [ ] **Step 5: Commit** — `git add src/components/credit-cards/cartoes-paineis.tsx src/components/credit-cards/cartoes-paineis.test.ts docs/superpowers/specs/2026-12-04-limite-dropdown-design.md docs/superpowers/plans/2026-12-04-limite-dropdown.md docs/design/cartoes/limite-dropdown-opcoes.html`; mensagem `feat(cartoes): o menu de cadastrar limite mostra o ladrilho e o final de cada cartão`.
