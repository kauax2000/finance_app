# Play e pause no cartão da próxima cobrança · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um botão ⏸/▶ na ponta direita do cartão da próxima cobrança da folha de detalhe da
assinatura.

**Architecture:** O botão mora no `SubscriptionDetailBody` e chama o `onAtivaChange` que a folha
já recebe; nenhum estado novo.

**Tech Stack:** React, Tailwind v4, o `Button`/`Tooltip` do design system, Heroicons, Vitest
(`renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-11-29-assinatura-play-pause-design.md`

## Global Constraints

- `Button size="icon-md"`, sem `size-*` no ícone; ícones de `@heroicons/react/16/solid`
  (`PauseIcon`, `PlayIcon`).
- Ativa: `variant="secondary"`, `aria-label="Pausar assinatura"`, dica "Pausar".
- Pausada: `variant="primary"`, `aria-label="Reativar assinatura"`, dica "Reativar".
- O ⋯ não muda. Nenhum literal de cor nem medida crua (`npm run ds:audit`).

## Review Focus

- `activeToggleSaving` ligado: o botão fica `disabled` e com `aria-busy`, e um clique duplo
  não dispara a troca duas vezes.
- Ativa sem próxima data: o botão aparece mesmo assim.
- O clique no botão não pode cair no link nem no ⋯ (o botão é `type="button"`).
- Telefone: o alvo de 44 do `icon-md` não empurra o texto do cartão para fora (`min-w-0`
  no texto, o botão `shrink-0`).

---

### Task 1: O botão no cartão

**Files:**
- Modify: `src/components/subscriptions/subscription-detail-body.tsx` (o `Card` da próxima
  cobrança, ~l.236-259)
- Test: `src/components/subscriptions/subscription-detail-sheet.test.ts`

**Interfaces:**
- Consumes: as props `ativa`, `onAtivaChange(next: boolean)` e `activeToggleSaving` que o
  corpo já recebe. O `render()` do teste ganha `activeToggleSaving` por um parâmetro de opções.

- [ ] **Step 1: Escrever os testes que falham** em `describe("SubscriptionDetailBody — próxima cobrança (P3)")`:

```ts
it("ativa: o botão pausa, secundário", () => {
    const { html } = render()
    expect(html).toMatch(/aria-label="Pausar assinatura"/)
    expect(html).toMatch(/data-variant="secondary"[^>]*aria-label="Pausar assinatura"|aria-label="Pausar assinatura"[^>]*data-variant="secondary"/)
})
it("pausada: o botão reativa, primário", () => {
    const { html } = render({ is_active: false })
    expect(html).toMatch(/aria-label="Reativar assinatura"/)
})
it("ativa sem data: o botão aparece", () => {
    const { html } = render({ next_billing_date: null as unknown as string, start_date: "" })
    expect(html).toMatch(/aria-label="Pausar assinatura"/)
})
it("salvando: o botão espera", () => {
    const { html } = render({}, [], [NUBANK], { activeToggleSaving: true })
    expect(html).toMatch(/aria-label="Pausar assinatura"[^>]*disabled|disabled[^>]*aria-label="Pausar assinatura"/)
})
```

  Se o `Button` não escreve `data-variant`, confira a variante pela classe dela
  (`bg-secondary` / `bg-primary`).

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/subscriptions/subscription-detail-sheet.test.ts`
Expected: os 4 testes novos falham.

- [ ] **Step 3: Implementar.**
  - O `CardContent` ganha, depois do texto, um `Tooltip` com
    `TooltipTrigger asChild` e um `Button`.
  - O `Button` recebe `type="button"`, `size="icon-md"`, a variante e o rótulo das Global
    Constraints, `className="ml-auto shrink-0"`, `disabled={activeToggleSaving}`,
    `aria-busy={activeToggleSaving || undefined}` e `onClick={() => onAtivaChange(!ativa)}`.
  - O texto do cartão leva `min-w-0 flex-1`.
  - O `Tooltip` segue o padrão de `data-table.tsx` ~l.1577 (`TooltipContent` com o texto
    "Pausar" ou "Reativar").

- [ ] **Step 4: Rodar os testes, tsc, lint e o auditor**

Run: `npx vitest run src/components/subscriptions && npx tsc --noEmit && npx eslint src/components/subscriptions && npm run ds:audit -- src/components/subscriptions/subscription-detail-body.tsx`
Expected: tudo verde (o tsc pode listar só `.next/`).

- [ ] **Step 5: Ver no navegador.**
  - Abra `/subscriptions?sub=<id>` no desktop e a 375px.
  - O botão está à direita no cartão, 44 no toque.
  - Sem clicar: o banco é de produção.

- [ ] **Step 6: Jornada.**
  - `docs/JORNADAS.md` §8: o fluxograma ganha
    `sheet -->|"⏸ ou ▶ no cartão da próxima"| toggle`, e a linha "Detalhe" e a linha
    "Pausar e reativar" citam o botão.
  - `docs/atlas/template.html`: a mesma frase em "Pausar e reativar".
  - Depois, `python3 docs/atlas/build.py` e republicar o Atlas
    (https://claude.ai/artifact/1N43LFYP1YSVsWaRMaNTRL).

- [ ] **Step 7: Commit**

```bash
git add src/components/subscriptions/subscription-detail-body.tsx src/components/subscriptions/subscription-detail-sheet.test.ts docs/JORNADAS.md docs/atlas/template.html docs/atlas/atlas-jornadas.html docs/superpowers/specs/2026-11-29-assinatura-play-pause-design.md docs/superpowers/plans/2026-11-29-assinatura-play-pause.md docs/design/assinaturas/detalhe-play-pause.html
git commit -m "feat(assinaturas): play e pause no cartão da próxima cobrança"
```
