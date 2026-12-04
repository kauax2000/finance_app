# Cartões · "Novo cartão" em duas etapas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split the "Novo cartão" dialog into two steps: step 1 is the card, step 2 is the bill. The Cartões page reuses the shared `CreditCardCreateDialog`, so the dialog exists in one place.

**Architecture:**
- Task 1 splits `CreditCardFormFields` into two pieces, `CreditCardCardFields` and `CreditCardBillingFields`. `CreditCardFormFields` composes both, so "Editar cartão" stays byte-identical.
- Task 2 makes `CreditCardCreateDialog` two-step:
  - one `CustomForm` and one `FormSubmit`;
  - a pure `acaoDoEnvio` decides whether the submit advances, shows an error or saves;
  - `DialogSteps variant="dots"` shows the step.
- Task 3 replaces the Cartões page's own copy of the dialog with `CreditCardCreateDialog` and updates the journey map.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Vitest (node env, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-04-novo-cartao-duas-etapas-design.md` (mockup: `docs/design/cartoes/novo-cartao-etapas-opcoes.html`, option B).

## Global Constraints

- Copy, verbatim:
  - Step 1 title: "Novo cartão".
  - Step 2 title: `Fatura do ${name.trim()}`.
  - `DialogSteps` labels: `["O cartão", "A fatura"]`.
  - Buttons: "Cancelar", "Continuar", "Voltar", "Adicionar cartão".
- Toasts keep `id: "cadastrar-cartao"` and today's messages.
- No new design-system component. Tokens only, no hex. Nothing added to `globals.css`.
- Never stage or commit the owner's WIP files: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`. Stage by explicit path. Never use `git stash`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No E2E.

## Review Focus

- **Voltar, then Continuar:** every value typed in step 1 and step 2 is still there. The state lives in the dialog, and the fields unmount.
- **Closing at step 2 and reopening:** the dialog opens at step 1 with blank fields.
- **Enter in step 1** advances; it never saves. `acaoDoEnvio(0, …)` never returns `"salvar"`.
- **Invalid expiry ("13/30") or a missing brand** blocks Continuar at step 1, with today's toast text. The error is never discovered at step 2.
- **While saving** (`pending`), Voltar is disabled and the dialog cannot close. The latter is today's behaviour.

---

### Task 1: Split the form fields

**Files:**
- Modify: `src/components/credit-cards/credit-card-form-fields.tsx`
- Test: `src/components/credit-cards/credit-card-form-fields.test.ts` (reuse `render` and `noop`)

**Interfaces:**
- Produces:
  - `CreditCardCardFieldsProps = Pick<CreditCardFormFieldsProps, "idPrefix" | "name" | "onNameChange" | "lastFour" | "onLastFourChange" | "brand" | "onBrandChange" | "expiryMonth" | "onExpiryMonthChange" | "expiryYear" | "onExpiryYearChange">`;
  - `CreditCardBillingFieldsProps = Pick<CreditCardFormFieldsProps, "idPrefix" | "closingDay" | "onClosingDayChange" | "dueDay" | "onDueDayChange" | "creditLimit" | "onCreditLimitChange" | "holderUserId" | "onHolderUserIdChange">`;
  - `export function CreditCardCardFields(p: CreditCardCardFieldsProps)` renders the `RegisteredCreditCardFace` and the "O cartão" fieldset, unchanged;
  - `export function CreditCardBillingFields(p: CreditCardBillingFieldsProps)` renders the "A fatura" fieldset, Limite and Titular, unchanged;
  - `CreditCardFormFields` keeps its props and returns `<><CreditCardCardFields …/><CreditCardBillingFields …/></>`.

- [ ] **Step 1: Write the failing tests** in a new `describe("as duas metades")`:

```ts
it("CreditCardCardFields: o cartão e os campos dele, sem a fatura", () => {
    const html = renderToStaticMarkup(createElement(CreditCardCardFields, {
        idPrefix: "t", name: "Nubank Roxinho", onNameChange: noop, lastFour: "4821", onLastFourChange: noop,
        brand: null, onBrandChange: noop, expiryMonth: "", onExpiryMonthChange: noop, expiryYear: "", onExpiryYearChange: noop,
    }))
    expect(html).toContain("Nubank Roxinho")
    expect(html).toContain('id="t-last-four"')
    expect(html).toContain("Bandeira")
    expect(html).not.toContain("Fecha dia")
    expect(html).not.toContain("Limite")
})

it("CreditCardBillingFields: a fatura e o limite, sem o cartão", () => {
    const html = renderToStaticMarkup(createElement(CreditCardBillingFields, {
        idPrefix: "t", closingDay: "", onClosingDayChange: noop, dueDay: "", onDueDayChange: noop,
        creditLimit: "", onCreditLimitChange: noop,
    }))
    expect(html).toContain("Fecha dia")
    expect(html).toContain("Vence dia")
    expect(html).toContain("Limite")
    expect(html).not.toContain("Bandeira")
    expect(html).not.toContain('id="t-name"')
})

it("CreditCardFormFields continua sendo as duas metades, na mesma ordem", () => {
    const html = render()
    expect(html.indexOf("Bandeira")).toBeLessThan(html.indexOf("Fecha dia"))
})
```

- [ ] **Step 2:** Run `npx vitest run src/components/credit-cards/credit-card-form-fields.test.ts`. The new tests should FAIL because the two pieces are not exported yet.
- [ ] **Step 3: Implement.** Move the JSX into the two functions. `chipMarcado` goes to the card half; `DaySelect` stays as a module function. Drop the unused `formKey: _formKey` destructure from `CreditCardFormFields`, but keep `formKey` in the props type, because callers pass it.
- [ ] **Step 4:** Re-run. All tests should PASS, the old ones included.
- [ ] **Step 5:** Run `npx tsc --noEmit && npx eslint src/components/credit-cards/credit-card-form-fields.tsx && npm run ds:audit -- src/components/credit-cards/credit-card-form-fields.tsx`. Expect it clean.
- [ ] **Step 6: Commit** by explicit path, with the message `refactor(cartoes): o formulário do cartão em duas metades`.

### Task 2: The two-step `CreditCardCreateDialog`

**Files:**
- Modify: `src/components/credit-cards/credit-card-form-shared.ts` (add `acaoDoEnvio`)
- Create: `src/components/credit-cards/credit-card-form-shared.test.ts`
- Modify: `src/components/credit-cards/credit-card-create-dialog.tsx`

**Interfaces:**
- Consumes (from Task 1): `CreditCardCardFields` and `CreditCardBillingFields`.
- Produces:
  - `export type EtapaDoCartao = 0 | 1`
  - `export function acaoDoEnvio(etapa: EtapaDoCartao, dados: { lastFour: string; brand: string | null; expiryMonth: string; expiryYear: string }): { acao: "avancar" } | { acao: "salvar" } | { acao: "erro"; message: string }`
    - At step 0, it returns the first failure of `resolveCreditCardForSave({ lastFour, brand })`, then of `parseExpiryFields(expiryMonth, expiryYear)`, as `"erro"`. Otherwise it returns `"avancar"`.
    - At step 1, it always returns `"salvar"`. The full validation stays in `handleCreate`.
  - `CreditCardCreateDialogProps` gains `onCreated?: () => void`. It is called after a successful create (queued or not), before closing.

- [ ] **Step 1: Write the failing tests** in `credit-card-form-shared.test.ts`:

```ts
const ok = { lastFour: "4821", brand: "mastercard", expiryMonth: "08", expiryYear: "2031" }
it("etapa 1 válida avança, nunca salva", () => {
    expect(acaoDoEnvio(0, ok)).toEqual({ acao: "avancar" })
})
it("etapa 1 sem bandeira: o erro de hoje", () => {
    expect(acaoDoEnvio(0, { ...ok, brand: null })).toEqual({ acao: "erro", message: "Escolha a bandeira do cartão." })
})
it("etapa 1 com validade inválida para antes da fatura", () => {
    expect(acaoDoEnvio(0, { ...ok, expiryMonth: "13", expiryYear: "2030" })).toEqual({ acao: "erro", message: "Mês de validade deve ser entre 1 e 12." })
})
it("etapa 1 com final incompleto", () => {
    expect(acaoDoEnvio(0, { ...ok, lastFour: "48" })).toEqual({ acao: "erro", message: "Informe os 4 últimos dígitos do cartão." })
})
it("etapa 2 salva", () => {
    expect(acaoDoEnvio(1, ok)).toEqual({ acao: "salvar" })
})
```

- [ ] **Step 2:** Run `npx vitest run src/components/credit-cards/credit-card-form-shared.test.ts`. It should FAIL because `acaoDoEnvio` does not exist yet.
- [ ] **Step 3: Implement `acaoDoEnvio`** in `credit-card-form-shared.ts`. Import `resolveCreditCardForSave` from `@/lib/credit-card-number`.
- [ ] **Step 4:** Re-run. It should PASS.
- [ ] **Step 5: Rewrite the dialog body** in `credit-card-create-dialog.tsx`:
  - **Step state:**
    - `const [etapa, setEtapa] = React.useState<EtapaDoCartao>(0)`.
    - Set it to `0` in the open effect, where `createFormKey` bumps, and in `resetCreateForm`.
  - **The form's `onSubmit`:**
    - Call `e.preventDefault()`, then `acaoDoEnvio(etapa, …)`.
    - On `"erro"`, call `toastError(message, { id: TOAST_ID })`.
    - On `"avancar"`, call `setEtapa(1)`.
    - On `"salvar"`, run today's `handleCreate` body. Call `onCreated?.()` after the success toast.
  - **Header:**
    - `DialogTitle` shows "Novo cartão" at step 0, or `Fatura do ${name.trim()}` at step 1.
    - Below it: `<DialogSteps variant="dots" current={etapa} total={2} labels={["O cartão", "A fatura"]} />`.
  - **Body:**
    - Step 0 renders `CreditCardCardFields`; step 1 renders `CreditCardBillingFields` (same props as today).
    - Only one half is mounted at a time.
  - **Footer:**
    - At step 0: `DialogClose` with `FormCancel` "Cancelar", then `FormSubmit` "Continuar".
    - At step 1: `start={<Button variant="tertiary" type="button" disabled={saving} onClick={() => setEtapa(0)}>Voltar</Button>}`, then "Cancelar" and `FormSubmit` "Adicionar cartão".
  - **Focus on step change:**
    - A `useEffect` on `[etapa, open]` focuses `document.getElementById(etapa === 0 ? "cc-global-new-name" : "cc-global-new-close")`.
    - Skip the first open: the dialog's own autofocus handles that.
  - Update the component's JSDoc with one line about the two steps.
- [ ] **Step 6:** Run `npx tsc --noEmit && npx vitest run src/components/credit-cards && npx eslint src/components/credit-cards && npm run ds:audit -- src/components/credit-cards/credit-card-create-dialog.tsx`. Expect it clean.
- [ ] **Step 7: Commit** by explicit path, with the message `feat(cartoes): o Novo cartão em duas etapas`.

### Task 3: The Cartões page uses the shared dialog, plus the journey map

**Files:**
- Modify: `src/app/(app)/credit-cards/page-client.tsx`:
  - drop the local create `Dialog`, the create state (name … holderUserId, saving, `createFormKey`), `resetCreateForm` and `handleCreate`;
  - drop the imports that become unused.
- Test: `src/components/credit-cards/credit-card-create-dialog.test.ts` (new; a source assertion with `lerFonte` from `@/test/fonte`)
- Modify: `docs/JORNADAS.md` §6. The node `newCard` (line ~1018) becomes `"Cadastro em duas etapas: o cartão (apelido, final, validade, bandeira) e a fatura (fechamento, vencimento, limite, titular)"`.
- Modify: `docs/atlas/template.html`. Update the same journey's text where it describes the cadastro, and run `python3 docs/atlas/build.py`.

**Interfaces:**
- Consumes (from Task 2): `CreditCardCreateDialog({ open, onOpenChange, user, workspaceId, onCreated })`.

- [ ] **Step 1: Write the failing test:**

```ts
it("a página de Cartões usa o diálogo compartilhado, não uma cópia", () => {
    const src = lerFonte("src/app/(app)/credit-cards/page-client.tsx")
    expect(src).toContain("<CreditCardCreateDialog")
    expect(src).not.toContain("CreditCardFormFields")
    expect(src).not.toContain("handleCreate")
})
```

- [ ] **Step 2:** Run it. It should FAIL.
- [ ] **Step 3: Implement.** Render `<CreditCardCreateDialog open={createOpen} onOpenChange={setCreateOpen} user={user} workspaceId={currentWorkspaceId} onCreated={…} />` where the old `Dialog` was.
  - `onCreated` runs today's invalidation: `invalidateWorkspaceData(queryClient, currentWorkspaceId, { domains: ["credit_cards", "credit_card_expense_rows", "installment_plans"] })`.
  - Keep the `?new=1`, empty-state and dashed-card openers as they are.
- [ ] **Step 4:** Re-run, then run `npx vitest run src/components/credit-cards src/app`. Expect PASS.
- [ ] **Step 5:** Update `docs/JORNADAS.md` and `docs/atlas/template.html`, then run `python3 docs/atlas/build.py`.
- [ ] **Step 6:** Run `npx tsc --noEmit && npm run lint && npm run ds:audit -- "src/app/(app)/credit-cards/page-client.tsx"`. Expect it clean, apart from warnings that were already there.
- [ ] **Step 7: Commit** by explicit path: the page, the test, `docs/JORNADAS.md`, `docs/atlas/template.html` and `docs/atlas/atlas-jornadas.html`. Message: `feat(cartoes): a página usa o Novo cartão compartilhado`. The controller republishes the Atlas.
