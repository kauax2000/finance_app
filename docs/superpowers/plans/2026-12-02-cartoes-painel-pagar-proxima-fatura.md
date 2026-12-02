# Cartões — painel Pagar com a próxima fatura em destaque: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o número grande do painel Pagar passa a ser a fatura que o "Já paguei" marca, com cartão e prazo no contexto e ícone e tom pela situação.

**Architecture:** muda só `PainelPagar` em `src/components/credit-cards/cartoes-paineis.tsx` e os testes dele em `cartoes-paineis.test.ts`. Reusa `faturaMaisAntiga` (`lib/credit-cards/painel`), `estagioDaFatura` e `rotuloDoPrazo` (`lib/credit-cards/fatura-estagio`). Nenhuma peça nova do design system.

**Tech Stack:** Next.js 16, React, Vitest (`renderToStaticMarkup`), Heroicons.

**Spec:** `docs/superpowers/specs/2026-12-02-cartoes-painel-pagar-proxima-fatura-design.md`

## Global Constraints

- Tokens só; Heroicons pelo tamanho: `size-5` → `@heroicons/react/20/solid`.
- O "Já paguei" continua `variant="secondary" size="sm"` (o único `primary` da tela é o "Adicionar").
- O link "+N faturas" leva a `${ROUTES.BILLS}?${MODO_PARAM}=pendentes`, como o "ver todas" de hoje (sem mudança de jornada).
- O painel mantém três linhas (cabeçalho, valor, contexto) em todas as situações.
- Textos exatos: "+N faturas" (N = total − 1; "+1 fatura" quando N = 1), "Em dia", "Nenhuma fatura fechada para pagar".

## Review Focus

- Prazo de 0 e 1 dia: "vence hoje, 02/12" e "vence amanhã, 03/12" (data sempre depois de vírgula quando não vencida).
- Vencida ontem: "venceu ontem", sem data.
- Cartão inativo com fatura: não entra (já é regra de `faturaMaisAntiga`; o "+N" conta só as faturas dos ativos, `resumo.nFaturas`).
- Texto do link com inicial minúscula: o filho em `<span>` evita a maiúscula automática do `Button`, como no "ver todas".
- Pagamento em andamento: o botão segue `disabled` + `aria-busy`.

---

### Task 1: PainelPagar opção A

**Files:**
- Modify: `src/components/credit-cards/cartoes-paineis.tsx` (`TOM_LADRILHO`, imports de ícones, `PainelPagar`)
- Test: `src/components/credit-cards/cartoes-paineis.test.ts` (`describe("PainelPagar")`)

**Interfaces:**
- Consumes: `faturaMaisAntiga(lista): { bill: VirtualCreditCardBill; card: CreditCard } | null`; `estagioDaFatura(dueYmd, todayYmd): { estagio, dias }`; `rotuloDoPrazo(estagio, dias): string`.
- Produces: nada novo exportado; `PainelPagar` mantém as props `{ lista, resumo, onPago }`.

- [ ] **Step 1: Reescrever os testes do `describe("PainelPagar")`**

Fixture: `fatura(due)` já traz `amount_estimated: 1234.5`, cartão "Nubank", fechamento `2026-10-20`. Testes (substituem os atuais do bloco):

```ts
it("vencida com outra fatura: valor da mais antiga, cartão e prazo, +1 fatura", () => {
    const html = pagar([{ ...base, faturas: [fatura("2026-11-01"), { ...fatura("2026-12-10"), id: "x" }] }])
    expect(html).toContain("1.234,50")
    expect(html).not.toContain("2.469,00")
    expect(html).toMatch(/Nubank · venceu há \d+ dias/)
    expect(html).toContain('aria-label="Já paguei a fatura do Nubank de outubro, R$ 1.234,50"')
    expect(html).toContain("<span>+1 fatura</span>")
    expect(html).toContain('href="/bills?modo=pendentes"')
})
it("o +N fica na linha do valor, fora do cabeçalho e antes do contexto", () => { /* indexOf: card-content < "+1 fatura" < "Nubank ·" ; header() não contém "+1 fatura" */ })
it("uma fatura só: sem +N", () => { /* not.toContain("fatura</span>") */ })
it("longe do vencimento: calendário neutro e data depois do prazo", () => {
    // due "2999-01-01": contém "Nubank · vence em", ", 01/01", não contém --destructive-muted nem --warning-muted
})
it("vence em até 4 dias: relógio e tom de aviso", () => {
    // due = hoje + 2 (localYmdFromDate): contém "vence em 2 dias, DD/MM", "--warning-muted", "text-warning-muted-foreground"
})
it("vencida: triângulo, número e ladrilho de perigo", () => { /* due 2020-01-01: text-destructive no money-display, --destructive-muted, pointer-coarse:after:h-11 */ })
it("sem fatura: Em dia, ladrilho de sucesso e nenhum botão", () => {
    // contém "Em dia", "Nenhuma fatura fechada para pagar", "--success-muted"; não contém "<button", "R$ 0,00", "Nada para pagar"
})
```

Para distinguir os ícones sem depender do SVG, cada ícone recebe `data-icon="calendario" | "relogio" | "alerta" | "ok"` e o teste confere o atributo em cada situação.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/credit-cards/cartoes-paineis.test.ts`
Expected: FAIL nos testes de `PainelPagar`; `pagarMaisAntiga`, Limite e Gasto passam.

- [ ] **Step 3: Implementar**

- `TOM_LADRILHO` ganha `sucesso: "[--stat-tile:var(--success-muted)] [--stat-tile-ink:var(--success-muted-foreground)]"`.
- Ícones de `@heroicons/react/20/solid`: `CalendarIcon`, `ClockIcon`, `ExclamationTriangleIcon`, `CheckIcon`, todos `className="size-5"` com o `data-icon` do Step 1.
- Situação pela `estagioDaFatura(bill.due_date_ymd, hoje)`: `fechada` → neutro/calendário/`text-muted-foreground`; `vence_em_breve` → aviso/relógio/`text-warning-muted-foreground`; `vencida` → perigo/triângulo/`text-destructive-muted-foreground` e `MoneyDisplay` com `text-destructive`; sem fatura → sucesso/check.
- Valor: `MoneyDisplay value={bill.amount_estimated} size="2xl"`. Sem fatura, `<span>` "Em dia" no mesmo corpo do número (as classes de tipo do `MoneyDisplay size="2xl"`, lidas do componente, sem literal novo).
- Linha do valor: `flex items-baseline justify-between gap-x-3 flex-wrap`; com `resumo.nFaturas >= 2`, à direita o `Button asChild variant="underline" className="h-auto px-0 text-sm text-muted-foreground"` com `<Link><span>+{n} {fatura|faturas}</span></Link>`.
- Contexto: `${card.name} · ${rotuloDoPrazo(estagio, dias)}` + (`, ${ddmm(due)}` quando não vencida). Sem fatura: "Nenhuma fatura fechada para pagar".
- `aria-label`: `` `Já paguei a fatura do ${card.name} de ${mesPorExtenso(bill.statement_close_date_ymd)}, ${currencyBRL(bill.amount_estimated)}` ``.
- Sai: `nFaturas()` se ficar sem uso, a frase "a próxima/a mais antiga", o "ver todas".

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/components/credit-cards/ && npx tsc --noEmit && npm run lint -- src/components/credit-cards && npm run ds:audit -- src/components/credit-cards/cartoes-paineis.tsx`
Expected: tudo verde, auditor sem violação nova.

- [ ] **Step 5: Commit**

```bash
git add src/components/credit-cards/cartoes-paineis.tsx src/components/credit-cards/cartoes-paineis.test.ts
git commit -m "feat(cartoes): painel Pagar mostra a próxima fatura em destaque"
```
