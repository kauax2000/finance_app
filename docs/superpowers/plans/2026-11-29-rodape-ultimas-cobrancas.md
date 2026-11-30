# Rodapé de "Últimas cobranças" como linha de link · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O pé do cartão "Últimas cobranças" vira a linha tocável que abre Transações, com o
total, a contagem e "desde <mês de ano>"; o link do título sai.

**Architecture:** Só o `SubscriptionDetailBody` muda: o `CardFooter` vira um `Item`
interativo com `Link`, no padrão da `Linha` de Detalhes do mesmo arquivo.

**Tech Stack:** React, Next `Link`, `Item`/`ItemChevron`/`MoneyDisplay` do design system,
Vitest (`renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-11-29-rodape-ultimas-cobrancas-design.md`

## Global Constraints

- Destino: `/transactions?sub=${encodeURIComponent(s.id)}` (o mesmo de hoje).
- Linha: `Item variant="flush" interactive asChild` com `Link`, `ItemChevron` no fim; alvo
  de 48 no toque (o `Item` dá; não escreva `h-*`).
- Texto: "Já pago · N cobranças" / "Já recebido"; 1 → "cobrança". Segunda linha:
  `desde ${formatTransactionMonthYearPtBr(<data mais antiga>)}` em minúsculas, cinza.
- Par de identidade: as duas linhas de texto sem `gap`.
- O `PageSectionLink` "Ver em Transações" sai do `PageSectionHeader` da seção.
- Nenhuma cor ou medida crua (`npm run ds:audit`).
- Não fazer `git add` de `CLAUDE.md`, `src/components/ui/top-bar.tsx`,
  `graphify-out/graph.json` nem `docs/design/painel/*` (de outras sessões).

## Review Focus

- Cobranças fora de ordem: o "desde" usa a menor data, não a primeira da lista.
- Uma cobrança só: "1 cobrança", e o "desde" ainda aparece.
- Sem cobranças: nenhum link para `/transactions?sub=` no corpo.
- Receita: "Já recebido" na linha.
- A linha inteira é o link (o `href` envolve o texto e o valor), e o título da seção não
  tem mais "Ver em Transações".

---

### Task 1: A linha no pé do cartão

**Files:**
- Modify: `src/components/subscriptions/subscription-detail-body.tsx` (~l.290-327)
- Modify: `docs/JORNADAS.md` (l.1208 e l.1238), `docs/atlas/template.html` (mesma jornada)
- Test: `src/components/subscriptions/subscription-detail-sheet.test.ts`
  (`describe("SubscriptionDetailBody — cobranças")`)

**Interfaces:**
- Consumes: `resumoDoPago(ultimas)` (`{ total, quantidade } | null`), `receita`,
  `formatTransactionMonthYearPtBr` (já importado), `compareYmd` (já importado).

- [ ] **Step 1: Testes que falham**, no `describe` das cobranças:

```ts
it("o pé é o link para as cobranças, com o período", () => {
    const { html, texto } = render({}, [TRES[2], TRES[0], TRES[1]])
    expect(html).toMatch(/href="\/transactions\?sub=netflix"[^>]*>[\s\S]*?Já pago[\s\S]*?desde setembro de 2026[\s\S]*?167,70/)
    expect(texto).not.toContain("Ver em Transações")
})
it("uma cobrança: singular, com o período", () => {
    const { texto } = render({}, [TRES[0]])
    expect(texto).toContain("· 1 cobrança ")
    expect(texto).toContain("desde setembro de 2026")
})
it("sem cobranças, nenhum link para Transações", () => {
    expect(render().html).not.toContain("/transactions?sub=")
})
```


- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/components/subscriptions/subscription-detail-sheet.test.ts`
Expected: os 3 novos falham; os outros passam.

- [ ] **Step 3: Implementar.** Tirar o `actions` do `PageSectionHeader` da seção; trocar o
  `CardFooter` pela linha das Global Constraints. A data mais antiga sai de `ultimas` pelo
  `compareYmd`. Se `CardFooter` e `PageSectionLink` ficarem sem uso, tirar do import.

- [ ] **Step 4: Verificar**

Run: `npx vitest run src/components/subscriptions && npx tsc --noEmit && npx eslint src/components/subscriptions && npm run ds:audit -- src/components/subscriptions/subscription-detail-body.tsx`
Expected: tudo verde (o tsc pode listar só `.next/`).

- [ ] **Step 5: Jornada.** `docs/JORNADAS.md` l.1208: a aresta vira
  `"linha Já pago, no pé das Últimas cobranças"`; l.1238: "aberto pela linha \"Já pago\" no
  pé das Últimas cobranças do detalhe". `docs/atlas/template.html`: a mesma troca onde a
  jornada de Assinaturas cita a porta. Depois `python3 docs/atlas/build.py`.

- [ ] **Step 6: Commit**

```bash
git add src/components/subscriptions/subscription-detail-body.tsx src/components/subscriptions/subscription-detail-sheet.test.ts docs/JORNADAS.md docs/atlas/template.html docs/atlas/atlas-jornadas.html docs/superpowers/specs/2026-11-29-rodape-ultimas-cobrancas-design.md docs/superpowers/plans/2026-11-29-rodape-ultimas-cobrancas.md docs/design/assinaturas/rodape-ultimas-cobrancas.html
git commit -m "feat(assinaturas): o pé das últimas cobranças leva a Transações, com o período"
```
