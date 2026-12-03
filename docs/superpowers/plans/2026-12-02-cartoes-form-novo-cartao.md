# Cartões — formulário com o cartão em cima (A): plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o formulário de cartão (criar e editar) mostra o cartão ao vivo em cima, pede o final (4 dígitos) e a bandeira em vez do número inteiro, e agrupa os campos em "O cartão" e "A fatura".

**Architecture:** a validação muda em `src/lib/credit-card-number.ts` (`resolveCreditCardForSave` passa a receber `lastFour` + `brand`). A UI muda em `src/components/credit-cards/credit-card-form-fields.tsx`, usado por três chamadores, que trocam o estado `cardNumber` por `lastFour` + `brand`.

**Tech Stack:** Next.js 16, React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-cartoes-form-novo-cartao-design.md`

## Global Constraints

- Banco não muda: `last_four` 4 dígitos, `brand` texto.
- Valores de `brand` gravados: "Visa", "Mastercard", "Elo", "American Express", "Hipercard", e `CREDIT_CARD_BRAND_UNIDENTIFIED` ("Bandeira não identificada") para "Outra".
- Rótulos dos chips, nesta ordem: Visa, Mastercard, Elo, Amex, Hipercard, Outra.
- Textos: grupos "O cartão" e "A fatura"; campos "Nome" (placeholder "Ex.: Nubank Roxinho"), "Final" (placeholder "4 dígitos"), "Validade" (placeholder "MM/AA"), "Bandeira", "Fecha dia", "Vence dia", "Limite" (opcional). Criar: título "Novo cartão", sem descrição, botão "Adicionar cartão". Editar: "Editar cartão" / "Salvar".
- Validade opcional: os dois vazios ou mês 1–12 com ano; "AA" vira 20AA antes de `parseExpiryFields`.
- Componentes do catálogo: `FieldSet`/`FieldLegend`, `FormInput`, `RadioGroup variant="chip"`, `Select`; tokens só; nada em `src/app/` além do estado e do salvar.
- `TitularDoCartaoWireframe` não muda.

## Review Focus

- Editar um cartão "Diners Club": o chip "Outra" aparece marcado, e salvar sem mexer regrava "Diners Club" (não "Bandeira não identificada").
- Final com letras ou colado com espaço: só dígitos entram, até 4.
- Validade "1/2" incompleta: erro de validade, não salva.
- O cartão ao vivo com nome vazio, final vazio e sem bandeira não quebra (mostra "Nome do cartão" e "0000").
- O `CreditCardCreateDialog` global (aberto de outras telas) ganha o mesmo formulário e o mesmo título.

---

### Task 1: validação pelo final e pela bandeira

**Files:**
- Modify: `src/lib/credit-card-number.ts` (`resolveCreditCardForSave`, novo `BANDEIRAS_DO_FORMULARIO`)
- Test: `src/lib/credit-card-number.test.ts` (`describe("resolveCreditCardForSave")`)

**Interfaces:**
- Produces:
  - `type ResolveCreditCardForSaveInput = { lastFour: string; brand: string | null }`
  - `resolveCreditCardForSave(input): { ok: true; lastFour: string; brand: string } | { ok: false; message: string }`
  - `BANDEIRAS_DO_FORMULARIO: readonly { rotulo: string; valor: string }[]` com os seis pares da Global Constraints (Outra → `CREDIT_CARD_BRAND_UNIDENTIFIED`).

- [ ] **Step 1: Reescrever os testes de `resolveCreditCardForSave`**

```ts
it("aceita 4 dígitos e a bandeira", () => {
    expect(resolveCreditCardForSave({ lastFour: "4821", brand: "Visa" })).toEqual({ ok: true, lastFour: "4821", brand: "Visa" })
})
it("final com menos de 4 dígitos é recusado", () => {
    expect(resolveCreditCardForSave({ lastFour: "48", brand: "Visa" })).toEqual({ ok: false, message: "Informe os 4 últimos dígitos do cartão." })
})
it("sem bandeira é recusado", () => {
    expect(resolveCreditCardForSave({ lastFour: "4821", brand: null })).toEqual({ ok: false, message: "Escolha a bandeira do cartão." })
})
it("bandeira fora da lista é mantida (cartão antigo)", () => {
    expect(resolveCreditCardForSave({ lastFour: "4821", brand: "Diners Club" })).toMatchObject({ ok: true, brand: "Diners Club" })
})
it("as bandeiras do formulário, na ordem, com Outra = não identificada", () => {
    expect(BANDEIRAS_DO_FORMULARIO.map((b) => b.rotulo)).toEqual(["Visa", "Mastercard", "Elo", "Amex", "Hipercard", "Outra"])
    expect(BANDEIRAS_DO_FORMULARIO.find((b) => b.rotulo === "Amex")!.valor).toBe("American Express")
    expect(BANDEIRAS_DO_FORMULARIO.at(-1)!.valor).toBe(CREDIT_CARD_BRAND_UNIDENTIFIED)
})
```
Os testes dos outros helpers (`normalizeCardDigits`, `detectCreditCardBrand`, `passesLuhn`…) ficam: os helpers ficam no arquivo.

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/credit-card-number.test.ts` → FAIL nos novos.
- [ ] **Step 3: Implementar** — `lastFour` só com `/^\d{4}$/` depois de tirar não-dígitos; `brand` vazio/`null` recusa; o resto passa como veio. Os chamadores ainda não compilam: tudo bem até a Task 2 (não rode `tsc` aqui).
- [ ] **Step 4: Rodar e ver passar** — o mesmo comando → PASS.
- [ ] **Step 5: Commit** — `feat(cartoes): validação do cartão pelo final e pela bandeira`.

### Task 2: o formulário A e os três chamadores

**Files:**
- Modify: `src/components/credit-cards/credit-card-form-fields.tsx`
- Modify: `src/app/(app)/credit-cards/page-client.tsx` (diálogo de criar)
- Modify: `src/components/credit-cards/credit-card-create-dialog.tsx` (diálogo global de criar)
- Modify: `src/app/(app)/credit-cards/[cardId]/page-client.tsx` (editar)
- Delete: `src/components/credit-cards/credit-card-brand-preview.tsx` (se nada mais o importar)
- Test: `src/components/credit-cards/credit-card-form-fields.test.ts` (novo)

**Interfaces:**
- Consumes: `resolveCreditCardForSave({ lastFour, brand })`, `BANDEIRAS_DO_FORMULARIO` (Task 1); `RegisteredCreditCardFace({ card, size: "md", showInactiveBadge })` de `registered-credit-card-face.tsx`.
- Produces: `CreditCardFormFieldsProps` sem `cardNumber`/`onCardNumberChange`/`savedLastFour`; com `lastFour`, `onLastFourChange`, `brand: string | null`, `onBrandChange(v: string)`. Validade continua `expiryMonth`/`expiryYear` nas props (o campo único "MM/AA" divide e junta; o ano guardado em 4 dígitos).

- [ ] **Step 1: Teste do formulário** (`renderToStaticMarkup` de `CreditCardFormFields` com props mínimas)

```ts
it("tem o cartão ao vivo em cima, os grupos O cartão e A fatura, e não pede o número", () => {
    const html = render({ name: "Nubank Roxinho", lastFour: "4821", brand: "Mastercard", expiryMonth: "08", expiryYear: "2032" })
    expect(html.indexOf("NUBANK ROXINHO") >= 0 || html.indexOf("Nubank Roxinho") >= 0).toBe(true)
    expect(html).toContain("4821")
    expect(html.indexOf('data-slot="field-set"')).toBeGreaterThan(html.indexOf("4821")) // o rosto vem antes dos campos
    expect(html).toContain(">O cartão<")
    expect(html).toContain(">A fatura<")
    expect(html).toContain("Final")
    expect(html).toContain('placeholder="MM/AA"')
    expect(html).toContain('value="08/32"')
    expect(html).not.toContain("Número do cartão")
    expect(html).not.toContain("Entenda o ciclo")
})
it("as bandeiras são chips de escolha única, com a escolhida marcada", () => {
    // contém os 6 rótulos; o "Mastercard" com data-state="checked"/aria-checked="true"
})
it("bandeira salva fora da lista marca Outra", () => { /* brand "Diners Club" → "Outra" marcado */ })
it("vazio não quebra: Nome do cartão e 0000", () => { /* name "", lastFour "", brand null */ })
```
Ajustar a forma de achar `field-set`/chip ao markup real dos componentes (ler `field.tsx` e `radio-group.tsx`).

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/credit-cards/credit-card-form-fields.test.ts`.
- [ ] **Step 3: Implementar o formulário** — ordem do spec: rosto (`RegisteredCreditCardFace size="md" showInactiveBadge={false}` com `card={{ id: "novo", name: name || "Nome do cartão", last_four: lastFour.padEnd(4, "0"), brand, expiry_month, expiry_year, is_active: true }}`) → `FieldSet` "O cartão" (Nome; `FieldRow` Final + Validade; Bandeira com `RadioGroup variant="chip"`, o valor marcado é o `brand` se estiver em `BANDEIRAS_DO_FORMULARIO`, senão "Outra" quando houver `brand`) → `FieldSet` "A fatura" (os dois `Select` de hoje com rótulos "Fecha dia" e "Vence dia", e o `CreditCardBillingFormPreview`; sai o `Collapsible`, o texto longo e o `CalendarIcon` da legenda) → Limite → Titular. Escolher "Outra" grava `CREDIT_CARD_BRAND_UNIDENTIFIED`; para não trocar a bandeira de um cartão antigo, só chame `onBrandChange` quando a pessoa clicar.
- [ ] **Step 4: Os três chamadores** — trocar `cardNumber` por `lastFour` (inicial `""`; no editar, `card.last_four`) e `brand` (inicial `null`; no editar, `card.brand`); chamar `resolveCreditCardForSave({ lastFour, brand })`; tirar o `luhnWarning` se existir. Criar: título "Novo cartão", sem `DialogDescription`, `FormSubmit` "Adicionar cartão".
- [ ] **Step 5: Verificar** — `npx vitest run src/components/credit-cards src/lib/credit-card-number.test.ts src/app && npx tsc --noEmit && npm run lint -- src/components/credit-cards "src/app/(app)/credit-cards" && npm run ds:audit -- src/components/credit-cards/credit-card-form-fields.tsx` → tudo verde (falhas antigas fora destes arquivos: registrar, não corrigir).
- [ ] **Step 6: Commit** — `feat(cartoes): formulário com o cartão em cima, final e bandeira`.
