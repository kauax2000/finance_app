# Observação na própria ficha · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Em Detalhes da folha da assinatura, "Adicionar observação" (e a nota que já existe)
abre o campo no lugar da linha, com Cancelar e Salvar, gravando só `notes`.

**Architecture:** O corpo (`SubscriptionDetailBody`) ganha um editor de nota local, que chama
`onNotasChange(notas)` e avisa o rascunho por `onRascunhoChange(sujo)`. A folha repassa o
rascunho ao `Sheet` (`dirty` + `confirmDiscard`) e a página salva com `updateSubscription`,
no molde de `handleToggleSubscriptionActive`.

**Tech Stack:** React, `Form`/`FormTextarea`/`FormCancel`/`FormSubmit` do design system,
`updateSubscription` (`lib/subscriptions/mutations.ts`), Vitest (`renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-11-30-observacao-na-ficha-design.md`
Mockup: `docs/design/assinaturas/observacao-na-ficha.html` (opção A).

## Global Constraints

- O campo abre no lugar da linha, dentro do mesmo `Card`/`ItemGroup divided`; os outros dados de
  Detalhes não se mexem. Foco já no campo ao abrir.
- Botões embaixo, à direita: **Cancelar** (`FormCancel`, `tertiary`) e **Salvar** (`FormSubmit`,
  `primary`). ⌘/Ctrl+Enter salva (o `Form` faz); Esc cancela.
- Salvar grava só `notes`. Texto só com espaços → `null`. Sem mudança → só fecha, sem gravar.
- Com erro: toast do app, o campo continua aberto com o texto.
- Texto não salvo + fechar a folha → "Descartar alterações?" (`Sheet dirty confirmDiscard`).
- "Adicionar categoria" continua chamando `onEditar`.
- Nenhuma cor ou medida crua (`npm run ds:audit`).
- Não fazer `git add` de `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`,
  `docs/design/painel/*`, nem de arquivos de outras sessões em `src/components/ui/`; `AGENTS.md`
  não entra nesta mudança.

## Review Focus

- Nota com só espaços: salva `null` e a linha volta a "Adicionar observação".
- Salvar sem mudar nada: fecha sem chamar `onNotasChange`.
- Erro ao gravar (`onNotasChange` devolve `false`): o campo fica aberto com o texto.
- Cancelar depois de digitar: volta ao estado anterior e o rascunho deixa de estar sujo.
- Trocar de assinatura com o campo aberto: o editor fecha (o corpo é da outra assinatura).

---

### Task 1: O editor da nota na ficha

**Files:**
- Modify: `src/components/subscriptions/subscription-detail-body.tsx` (linhas da Observação, ~l.428-440)
- Modify: `src/components/subscriptions/subscription-detail-sheet.tsx` (props do corpo, `Sheet`)
- Modify: `src/app/(app)/subscriptions/page-client.tsx` (handler novo, ao lado de `handleToggleSubscriptionActive` ~l.299)
- Test: `src/components/subscriptions/subscription-detail-sheet.test.ts`
- Modify: `docs/JORNADAS.md` (l.1215 e a linha "Detalhe" da tabela ~l.1243), `docs/atlas/template.html` (data da capa ~l.282 e "Detalhe por endereço" ~l.775), gerar `docs/atlas/atlas-jornadas.html`

**Interfaces:**
- `SubscriptionDetailBodyProps` ganha `onNotasChange?: (notas: string | null) => Promise<boolean>`
  e `onRascunhoChange?: (sujo: boolean) => void`. Sem `onNotasChange`, as duas linhas seguem
  chamando `onEditar` (quem não passa o handler não quebra).
- Função pura exportada do corpo: `notaParaSalvar(texto: string): string | null` (`trim()`
  vazio → `null`; senão o texto como digitado, sem trim interno).
- `SubscriptionDetailSheetProps` ganha `onNotesChange?: (subscriptionId: string, notes: string | null) => Promise<boolean>`.
- Página: `handleSaveSubscriptionNotes(id: string, notes: string | null): Promise<boolean>` com
  `updateSubscription({ workspaceId, subscriptionId: id, payload: { notes } })`, `toastError`
  no erro, `dispatchFinanceSubscriptionsMutated()` + `await refreshBundle()` no acerto.

- [ ] **Step 1: Testes que falham** (no `describe` de detalhes; o `render` do arquivo passa
  `onNotasChange` quando o teste pede):

```ts
it("com onNotasChange, Adicionar observação é um botão que não chama o Editar", () => {
    // estático: a linha existe como <button type="button"> com o texto
    const { html } = render({}, [], [NUBANK], { onNotasChange: async () => true })
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Adicionar observação/)
})
it("a nota existente vira botão quando dá para editar no lugar", () => {
    const { html } = render({ notes: "Plano família" }, [], [NUBANK], { onNotasChange: async () => true })
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*?Plano família/)
})
it("notaParaSalvar: só espaços vira null, o resto fica como foi digitado", () => {
    expect(notaParaSalvar("   \n ")).toBeNull()
    expect(notaParaSalvar("  Plano  família ")).toBe("  Plano  família ")
})
```

  E um teste de fonte (padrão `lerFonte` do projeto) que trava a ligação do rascunho:
  `subscription-detail-sheet.tsx` casa `/dirty=\{[^}]+\}\s*confirmDiscard/`.

- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-detail-sheet.test.ts` → os novos falham.

- [ ] **Step 3: Implementar.**
  - Corpo: estado `editandoNota: boolean` e `rascunho: string`; abrir copia `s.notes ?? ""`.
    Aberto, a linha vira um bloco (`px-4 py-3`, no lugar do `Item`) com `Form` (labels
    `hidden`, rótulo "Observação") + `FormTextarea` (`autoFocus`, `minRows={3}`, placeholder
    "Escreva uma observação…") + `FormActions` com `FormCancel` e `FormSubmit` "Salvar".
    O submit: `notaParaSalvar(rascunho)`; igual a `s.notes ?? null` → só fecha; senão
    `await onNotasChange(...)`, fecha só se `true`. Esc no campo cancela. `onRascunhoChange`
    recebe `editandoNota && rascunho !== (s.notes ?? "")` a cada mudança e `false` ao fechar.
    Fechar o editor quando `s.id` muda.
  - A nota existente: com `onNotasChange`, a linha "Observação" vira `Item interactive asChild`
    com `<button type="button">` (sem `ItemChevron`; ícone `PencilSquareIcon` como hoje).
  - Folha: estado `notaSuja`, `<Sheet dirty={notaSuja} confirmDiscard …>`; zera ao fechar a
    folha e ao trocar de assinatura; repassa `onNotasChange={(n) => onNotesChange(s.id, n)}`.
  - Página: o handler acima, passado como `onNotesChange` à `SubscriptionDetailSheet`.

- [ ] **Step 4:** `npx vitest run src/components/subscriptions && npx tsc --noEmit && npx eslint src/components/subscriptions "src/app/(app)/subscriptions" && npm run ds:audit -- src/components/subscriptions/subscription-detail-body.tsx` → verde (o tsc pode listar só `.next/`).

- [ ] **Step 5: Jornada.** `docs/JORNADAS.md` l.1215: tirar a aresta
  `sheet -->|"Detalhes: Adicionar observação"| editInline`; na linha "Detalhe" da tabela, trocar
  "Sem categoria ou sem observação, a linha é … e abre o Editar da folha." por: sem categoria,
  "Adicionar categoria" abre o Editar; a observação (nova ou existente) abre o campo no lugar da
  linha, com Cancelar e Salvar, e grava só a nota (30/nov/2026). `docs/atlas/template.html`: o
  mesmo em "Detalhe por endereço" e uma entrada nova no começo da data da capa. Depois
  `python3 docs/atlas/build.py`.

- [ ] **Step 6: Commit** `feat(assinaturas): a observação se escreve na própria ficha`, com
  os arquivos acima, a spec, este plano e o mockup `docs/design/assinaturas/observacao-na-ficha.html`.
