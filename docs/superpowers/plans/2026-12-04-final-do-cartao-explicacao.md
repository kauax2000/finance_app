# O final do cartão: por que pedimos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No formulário do cartão, ao focar o campo Final, surge abaixo da linha Final/Validade a frase que diz por que pedimos os 4 dígitos.

**Architecture:** Um estado local `finalExplicado` em `CreditCardFormFields` liga no primeiro `onFocus` do Final e não desliga mais. A frase fica sempre no DOM: `sr-only` antes, visível e com `disclosure-reveal` depois. O campo Final a cita por `aria-describedby`.

**Tech Stack:** React 19, Next 16, Tailwind v4, Heroicons, vitest (render estático com `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-04-final-do-cartao-explicacao-design.md`

## Global Constraints

- Texto exato: "Só os 4 últimos dígitos, nunca o número inteiro. Eles separam este cartão dos outros nas listas e acham a compra certa quando você lança pelo iPhone."
- Ícone `LockClosedIcon` de `@heroicons/react/16/solid`; texto em `Caption` (`@/components/ui/typography`); sem caixa nem fundo.
- Só tokens; nenhum componente, variant ou token novo no design system.
- Arquivos do dono que não se tocam nem se commitam: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`.
- `git add` só por caminho explícito; sem push; commit termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. O `FormInput`/`FieldControl` escreve o próprio `aria-describedby`: o id da frase não pode ser apagado por ele, nem apagar o dele (os dois ids juntos).
2. Edição (tela do cartão, `page-client.tsx:873`) abre com o Final preenchido: a frase só aparece no foco, como no Novo cartão.
3. Movimento reduzido: `disclosure-reveal` já zera no `prefers-reduced-motion`; nada de animação própria.
4. A frase não pode empurrar a Validade nem quebrar a `FieldRow` (fica fora dela, na largura inteira).
5. Telefone (gaveta): o texto quebra em várias linhas sem cortar.

---

### Task 1: A frase do Final

**Files:**
- Modify: `src/components/credit-cards/credit-card-form-fields.tsx` (o bloco `FieldRow` do Final/Validade, ~linhas 179–210)
- Test: `src/components/credit-cards/credit-card-form-fields.test.ts`

**Interfaces:**
- Produces: id da frase `${idPrefix}-last-four-why`; constante exportada `POR_QUE_O_FINAL: string` com o texto exato.

- [ ] **Step 1: Write the failing tests** (no `describe` existente do arquivo, usando o `render()` dele)

```ts
it("a frase do final existe antes do foco, só para o leitor de tela", () => {
    const html = render()
    expect(html).toContain(POR_QUE_O_FINAL)
    expect(html).toMatch(/id="t-last-four-why"[^>]*class="[^"]*sr-only/)
})

it("o campo Final cita a frase no aria-describedby, junto da própria ajuda", () => {
    const html = render()
    expect(html).toMatch(/id="t-last-four"[^>]*aria-describedby="[^"]*t-last-four-why/)
})

it("a frase aparece no primeiro foco e não some no blur", () => {
    const fonte = readFileSync("src/components/credit-cards/credit-card-form-fields.tsx", "utf8")
    expect(fonte).toMatch(/onFocus=\{\(\) => setFinalExplicado\(true\)\}/)
    expect(fonte).not.toMatch(/setFinalExplicado\(false\)/)
    expect(fonte).toContain("disclosure-reveal")
})
```

(A ordem dos atributos no `renderToStaticMarkup` pode pôr `aria-describedby` antes do `id`; ajuste a regex para casar nas duas ordens, sem afrouxar o que ela prova.)

- [ ] **Step 2: Run, expect FAIL**

Run: `npx vitest run src/components/credit-cards/credit-card-form-fields.test.ts`
Expected: FAIL (`POR_QUE_O_FINAL` não exportado).

- [ ] **Step 3: Implement** em `credit-card-form-fields.tsx`

- `export const POR_QUE_O_FINAL = "<texto exato>"`.
- `const [finalExplicado, setFinalExplicado] = React.useState(false)` dentro do componente que desenha o Final.
- No `FormInput` do Final: `onFocus={() => setFinalExplicado(true)}` e `aria-describedby` com `${idPrefix}-last-four-why`. Se o `FieldControl` sobrescrever o `aria-describedby` de quem chama, junte os ids lá dentro do jeito que o `field.tsx` já faz para outras ajudas (não perca o id dele).
- Logo **depois** da `FieldRow` (fora dela), o elemento com `id={`${idPrefix}-last-four-why`}`: `LockClosedIcon` (`aria-hidden`, `size-3.5` ou o corpo do micro, `text-muted-foreground`, `shrink-0`) + `Caption` com o texto; `flex gap-2 items-start`. Sem o estado: `sr-only`. Com o estado: visível e `disclosure-reveal`.

- [ ] **Step 4: Run, expect PASS**

Run: `npx vitest run src/components/credit-cards && npx tsc --noEmit && npm run lint -- src/components/credit-cards/credit-card-form-fields.tsx && npm run ds:audit -- src/components/credit-cards/credit-card-form-fields.tsx`
Expected: tudo verde, auditor sem achado novo.

- [ ] **Step 5: Commit**

```bash
git add src/components/credit-cards/credit-card-form-fields.tsx src/components/credit-cards/credit-card-form-fields.test.ts docs/superpowers/specs/2026-12-04-final-do-cartao-explicacao-design.md docs/superpowers/plans/2026-12-04-final-do-cartao-explicacao.md docs/design/cartoes/final-explicacao-opcoes.html
git commit -m "feat(cartoes): o Final diz por que pedimos os 4 dígitos, ao focar o campo"
```
