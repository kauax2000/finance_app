# Cartões — grade com o nome em cima (A2): plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o cartão da grade do desktop mostra o nome inteiro acima do rosto, o valor a pagar em destaque com o selo do prazo, a fatura aberta numa linha miúda e o limite com a barra; o tracejado "Adicionar cartão" sai.

**Architecture:** muda `CartaoDaGrade`/`Grade`/`CartoesGrade` em `src/components/credit-cards/cartao-da-grade.tsx`, ganha a prop `showName` em `RegisteredCreditCardFace`, e o `page-client` deixa de passar `onAdicionar`. Testes em `cartao-da-grade.test.ts`.

**Tech Stack:** Next.js 16, React, Vitest (`renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-02-cartoes-grade-nome-em-cima-design.md`

## Global Constraints

- Tokens só; nenhum literal novo de cor ou px. Componentes do catálogo: `Badge`, `MoneyDisplay`, `LimitBar`, `Card`.
- O cartão inteiro continua o link, com o mesmo `aria-label` (`nomeDoLink`, sem mudança).
- Textos exatos: "final 3063" (`final ${card.last_four}`), "A pagar", "Em dia", `fatura aberta R$ X · fecha DD/MM`, "Limite", `R$ X livres de R$ Y`, "não cadastrado".
- O valor a pagar: `MoneyDisplay` com `className="text-xl font-semibold"`.
- Sem fios entre os blocos (sai o `DescriptionList divided`).
- `RegisteredCreditCardFace` sem `showName` desenha como hoje (detalhe e pilha não mudam).

## Review Focus

- Nome longo ("Bradesco Visa Infinity" numa coluna estreita): corta com "…", e "final 3063" nunca some (`shrink-0`).
- Sem fatura: "Em dia", sem selo e sem `R$` nessa linha.
- Convidado: sem link, sem limite, título acima do rosto; mantém o rótulo/selo/valor de hoje.
- Inativo: selo "Inativo" continua, e o grupo recolhido continua.
- Nenhum "Adicionar cartão" na grade, com ou sem permissão; o "Novo cartão" do cabeçalho segue abrindo o diálogo.

---

### Task 1: cartão da grade A2

**Files:**
- Modify: `src/components/credit-cards/registered-credit-card-face.tsx` (prop `showName?: boolean`, padrão `true`; com `false` o `<p>` do nome não é renderizado, a linha da validade fica no lugar)
- Modify: `src/components/credit-cards/cartao-da-grade.tsx` (`Ficha`, `CartaoDaGrade`, `Grade`, `CartoesGrade`: tirar `onAdicionar` e o tracejado)
- Modify: `src/app/(app)/credit-cards/page-client.tsx` (não passar `onAdicionar` a `CartoesGrade`)
- Test: `src/components/credit-cards/cartao-da-grade.test.ts`

**Interfaces:**
- Produces: `RegisteredCreditCardFace({ ..., showName?: boolean })`; `CartoesGrade({ lista, somenteLeitura })` (sem `onAdicionar`).

- [ ] **Step 1: Atualizar os testes**

Substituir/ajustar no `describe("CartaoDaGrade")`:
```ts
it("o título é o nome inteiro e o final, acima do rosto; o rosto não repete o nome", () => {
    const html = grade(nubank)
    const titulo = html.indexOf(">Nubank Roxinho<")
    expect(titulo).toBeGreaterThan(-1)
    expect(html).toContain("final 4821")
    expect(html.match(/Nubank Roxinho</g)).toHaveLength(1)
})
it("a pagar: valor grande com o selo; fatura aberta numa linha; limite com a barra; sem fios", () => {
    const html = grade(nubank)
    expect(html).toContain("A pagar")
    expect(html).toMatch(/text-xl font-semibold[^>]*>[^<]*R\$ 2\.184,30|R\$ 2\.184,30/)
    expect(html).toContain("vence em 3 dias")
    expect(html).toMatch(/fatura aberta R\$ 1\.150,00 · fecha 27\/\d{2}/)
    expect(html).toContain("R$ 3.905,70 livres de R$ 8.000,00")
    expect(html).toContain('data-slot="limit-bar"')
    expect(html).not.toContain('data-divided="true"')
})
it("sem fatura fechada: Em dia, sem selo", () => { /* grade({...nubank, faturas: []}): contém "Em dia", não contém "vence em 3 dias" */ })
```
Manter: "sem limite: não cadastrado, sem barra", link único com o mesmo `aria-label`, convidado (sem link/barra, com "R$ 2.184,30"), convidado neutro, casco da grade, "só o inativo tem selo".
No `describe("CartoesGrade")`: trocar os dois testes do tracejado por um: `CartoesGrade` não tem "Adicionar cartão" nem `data-variant="dashed"` com `somenteLeitura` falso e verdadeiro.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/credit-cards/cartao-da-grade.test.ts`
Expected: FAIL nos testes novos.

- [ ] **Step 3: Implementar**

Ordem no `CardContent` (`flex flex-col gap-4`): título (`flex min-w-0 items-baseline justify-between gap-2`: nome `truncate font-medium`, "final" `shrink-0 text-sm text-muted-foreground`) → `CreditCardFaceTilt` com `RegisteredCreditCardFace showName={false}` → a ficha (só quando não é convidado) → selo Inativo.
Ficha: `div.flex.flex-col.gap-3`, três blocos:
- A pagar: `span` "A pagar" (`text-sm text-muted-foreground`), linha `flex items-center justify-between gap-2` com `MoneyDisplay value={faturas[0].amount_estimated} className="text-xl font-semibold"` e o `Badge` do `principal.selo` (como hoje); sem fatura, `span` "Em dia" `text-xl font-semibold text-muted-foreground`, sem selo. Abaixo, `span text-sm text-muted-foreground` com `fatura aberta ${currencyBRL(aberta)} · fecha ${fechaEm(item)}`.
- Limite: linha `flex items-baseline justify-between gap-2 text-sm` ("Limite" apagado · texto de hoje), e `LimitBar` como hoje embaixo.
O convidado mantém o bloco de hoje (rótulo, selo, valor). `Grade` e `CartoesGrade` perdem `onAdicionar`; `PlusIcon` sai se ficar sem uso. `page-client` deixa de passar `onAdicionar`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/components/credit-cards/ src/app && npx tsc --noEmit && npm run lint -- src/components/credit-cards "src/app/(app)/credit-cards" && npm run ds:audit -- src/components/credit-cards/cartao-da-grade.tsx`
Expected: tudo verde.

- [ ] **Step 5: Commit**

```bash
git add src/components/credit-cards/ "src/app/(app)/credit-cards/page-client.tsx"
git commit -m "feat(cartoes): grade com o nome em cima e o a pagar em destaque"
```
