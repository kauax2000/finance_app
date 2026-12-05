# A dica abre com um leve atraso — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No desktop, a `Tooltip` deixa de abrir no instante em que o cursor passa: espera 450ms parado em cima; a vizinha abre na hora se o cursor chegar nela até 100ms depois de a anterior fechar. (Revisão de 05/12: os tempos do Linear, lidos no código do app, `transitionDelay ?? 450` e a janela de 100ms.)

**Architecture:** O atraso é do `TooltipProvider` (`src/components/ui/tooltip.tsx`), que está uma vez só no layout raiz e hoje fixa `delayDuration = 0`. Mudar o padrão dele muda todas as dicas do app de uma vez; nenhuma tela declara `delayDuration`.

**Tech Stack:** React 19, Radix Tooltip, vitest (regex no fonte com `lerFonte`/`semComentarios` de `@/test/fonte`).

**Spec:** pedido do dono em 05/12/2026: "Ajuste o atraso para as tooltips aparecerem no desktop. Dei um leve atraso para elas." Sem spec escrita; este plano é a decisão.

## Global Constraints

- `delayDuration` padrão do `TooltipProvider`: `450` (ms), o do Linear.
- `skipDelayDuration` padrão: `100` (ms), a janela do Linear.
- Quem passa `delayDuration`/`skipDelayDuration` ao provider continua vencendo.
- O foco por teclado abre na hora (o Radix não atrasa o foco) — não mexer nisso.
- A confirmação (`confirmation`) continua abrindo na hora (ela controla `open`).
- Página `/designsystem/tooltip` (`src/app/designsystem/docs/tooltip.tsx`): a descrição da seção "Padrão…" ganha uma frase dizendo o atraso de 450ms no cursor, a vizinha na hora e o foco na hora.
- Arquivos do dono que não se tocam nem se commitam: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`.
- `git add` só por caminho explícito; sem push; commit termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A dica da `Sidebar` recolhida e a do botão de recolher: passar de um ícone a outro abre a vizinha na hora (o `skipDelayDuration`).
2. A confirmação "Copiado" de um botão de copiar ainda aparece sem esperar.
3. O Tab num botão com dica mostra a dica na hora.
4. Nenhum `Tooltip` do app declara `delayDuration` próprio que passaria a divergir.
5. Testes que renderizam com `TooltipProvider` (`categorias-do-mes.test.ts`, `subscription-detail-sheet.test.ts`) continuam passando.

---

### Task 1: O atraso do provider

**Files:**
- Modify: `src/components/ui/tooltip.tsx` (`TooltipProvider`, ~linhas 25-36)
- Modify: `src/app/designsystem/docs/tooltip.tsx` (descrição da seção "Padrão, e sobre um controle desabilitado")
- Test: `src/components/ui/tooltip-atraso.test.ts` (novo)

**Interfaces:**
- Produces: `TooltipProvider({ delayDuration = 450, skipDelayDuration = 100, ...props })`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import { lerFonte, semComentarios } from "@/test/fonte"

describe("o atraso da dica", () => {
  it("o provider usa os tempos do Linear: 450ms, e a vizinha na hora por 100ms", () => {
    const src = semComentarios(lerFonte("src/components/ui/tooltip.tsx"))
    expect(src).toMatch(/delayDuration = 450/)
    expect(src).toMatch(/skipDelayDuration = 100/)
    expect(src).not.toMatch(/delayDuration = 0\b/)
  })

  it("nenhuma tela fixa outro atraso", () => {
    const src = semComentarios(lerFonte("src/app/layout.tsx"))
    expect(src).not.toMatch(/delayDuration/)
  })
})
```

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/components/ui/tooltip-atraso.test.ts`

- [ ] **Step 3: Implement** conforme as Global Constraints, com um comentário de uma linha no provider dizendo o porquê (o cursor que só passa não acende dica; a vizinha abre na hora). Atualize a frase da página de docs.

- [ ] **Step 4: Run, expect PASS** — `npx vitest run src/components/ui/tooltip-atraso.test.ts src/components/categories/categorias-do-mes.test.ts src/components/subscriptions/subscription-detail-sheet.test.ts && npx tsc --noEmit && npx eslint src/components/ui/tooltip.tsx src/app/designsystem/docs/tooltip.tsx`

- [ ] **Step 5: Commit** — `git add src/components/ui/tooltip.tsx src/components/ui/tooltip-atraso.test.ts src/app/designsystem/docs/tooltip.tsx docs/superpowers/plans/2026-12-05-atraso-da-dica.md`; mensagem `feat(ui): a dica abre com um leve atraso no cursor`.
