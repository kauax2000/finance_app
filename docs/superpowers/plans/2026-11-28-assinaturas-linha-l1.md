# Assinaturas — a linha L1/L1c · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a linha da agenda de Assinaturas pela L1c no desktop (uma linha em colunas) e pela L1 no telefone (ladrilho, nome sobre "Mensal · ••3063", valor sobre "qua, 2 dez · em 4 dias"), sem a folhinha.

**Architecture:** Três textos novos e puros em `src/lib/subscriptions/agenda.ts` (data curta, data com dia da semana curto, legenda curta), testados. A `SubscriptionRow` vira uma árvore só com colunas que aparecem do `md` para cima; o esqueleto acompanha.

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`environment: "node"`, testes de componente com `renderToStaticMarkup` em `*.test.ts`).

**Spec:** `docs/superpowers/specs/2026-11-28-assinaturas-linha-l1-design.md` · mockup `docs/design/assinaturas/lista-l1-opcoes.html` (L1 e L1c).

## Global Constraints

- `AGENTS.md` é a regra: tokens, Heroicons pelo tamanho, uma árvore só (nada de trocar componente por `isMobile` nem de duas árvores `md:hidden`/`hidden md:flex` da mesma peça inteira), raio da escala, par de identidade sem `gap`.
- Distância: "perto" (≤ 4 dias) `text-warning-muted-foreground`; "atrasada" `text-destructive`; pausada esmaecida (`Item inactive`) e sem distância.
- Receita: `Badge tone="income"` "Receita" e `MoneyDisplay` com sinal em `income`.
- Desktop (≥ `md`): colunas data curta · ladrilho · nome · periodicidade · distância · valor; sem a forma de pagar. Telefone (< `md`): ladrilho · nome sobre legenda curta · valor sobre data com dia da semana curto e distância.
- Sem `DateTile` na linha. Grupos, somas, menu da linha, detalhe, filtro e Ordenar não mudam.
- Dev usa o banco de produção: não gravar dados. Verificação: `npx tsc --noEmit && npx eslint src/components/subscriptions src/lib/subscriptions && npx vitest run src/lib/subscriptions src/components/subscriptions` e `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (a pasta tem mudanças de outra sessão em `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json` e `docs/design/painel/`). Sem push.

## Review Focus

1. **Sem data** (`next_billing_date` e `start_date` ilegíveis): a linha não quebra; data curta e rótulo vazios. Teste na Task 1.
2. **Atrasada:** "atrasada há 2 dias" em `text-destructive` nas duas formas, agora sem a folhinha `overdue`. Teste na Task 2.
3. **Nome longo** ("Plano de saúde Temaki" e maiores): corta com reticências sem empurrar as colunas do desktop. Teste de classe na Task 2.
4. **Receita com cartão nulo** (Pix): legenda curta "Mensal · PIX". Teste na Task 1.
5. **Colunas alinhadas entre grupos:** larguras fixas iguais em toda linha (não dependem do conteúdo). Teste de classe na Task 2.

---

### Task 1: Textos curtos da linha

**Files:**
- Modify: `src/lib/subscriptions/agenda.ts`
- Test: `src/lib/subscriptions/agenda.test.ts`

**Interfaces:**
- Produces:
  - `dataCurta(ymd: string | null): string` — "2 dez"; `null`/ilegível → `""`.
  - `dataComDia(ymd: string | null): string` — "qua, 2 dez" (dia da semana abreviado em 3 letras minúsculas, sem ponto); `null`/ilegível → `""`.
  - `legendaCurta(s: WorkspaceSubscriptionListRow, cards: CreditCard[]): string` — periodicidade · "••<last_four>" quando o cartão existe; senão periodicidade · `paymentMethodLabel`; sem forma, só a periodicidade.

- [ ] **Step 1: Testes que falham** (em `agenda.test.ts`, com a fábrica `sub`/`card` que já existe)

```ts
describe("textos curtos da linha", () => {
  it("dataCurta", () => { expect(dataCurta("2026-12-02")).toBe("2 dez"); expect(dataCurta(null)).toBe(""); expect(dataCurta("x")).toBe("") })
  it("dataComDia", () => { expect(dataComDia("2026-12-02")).toBe("qua, 2 dez"); expect(dataComDia("2026-11-29")).toBe("dom, 29 nov"); expect(dataComDia(null)).toBe("") })
  it("legendaCurta com cartão", () => expect(legendaCurta(sub({ billing_interval: "monthly", payment_method: "credit_card", payment_credit_card_id: "c1" }), [card({ id: "c1", name: "Bradesco Visa Infinity", last_four: "3063" })])).toBe("Mensal · ••3063"))
  it("legendaCurta sem cartão", () => expect(legendaCurta(sub({ billing_interval: "monthly", payment_method: "pix" }), [])).toBe(`Mensal · ${paymentMethodLabel("pix")}`))
  it("legendaCurta sem forma", () => expect(legendaCurta(sub({ billing_interval: "yearly", payment_method: null }), [])).toBe("Anual"))
})
```

(Conferir no calendário: 29/11/2026 é domingo; ajustar o caso se não for, mantendo a forma "ddd, d mmm".)

- [ ] **Step 2:** `npx vitest run src/lib/subscriptions/agenda.test.ts` → FAIL (funções não existem).
- [ ] **Step 3:** Implementar as três em `agenda.ts`, reusando `parseYmdLocal`, `formatMonthShortPtBr` e o `cartaoDa` interno (mesmo arquivo); o dia curto sai de `toLocaleDateString("pt-BR", { weekday: "short" })` sem o ponto.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5: Commit** — `feat(assinaturas): textos curtos da linha (data e legenda)`

---

### Task 2: A linha L1c/L1 e o esqueleto

Abrir `docs/design/assinaturas/lista-l1-opcoes.html` (L1 e L1c) antes de começar.

**Files:**
- Modify: `src/components/subscriptions/subscription-row.tsx`
- Modify: `src/components/subscriptions/subscriptions-page-skeleton.tsx`
- Test: `src/components/subscriptions/subscription-agenda.test.ts`

**Interfaces:**
- Consumes: Task 1 (`dataCurta`, `dataComDia`, `legendaCurta`); `textoDaPeriodicidade` não — a coluna usa `subscriptionBillingIntervalLabel(s.billing_interval)` ("Mensal").
- Produces: `SubscriptionRow` com a mesma assinatura de props de hoje.

Forma (uma árvore só, `Item variant="flush" size="md" interactive`):
- `ColorTile size="md"` sempre visível (sai o `hidden md:flex`).
- Do `md` para cima, antes do ladrilho, a data curta numa coluna de largura fixa `w-14` (`hidden md:block`, `nums`, `text-sm font-medium`).
- `ItemContent` do nome: `ItemTitle` (nome truncado + selo Receita) e, só abaixo do `md`, `ItemDescription` com `legendaCurta`.
- Do `md` para cima, duas colunas fixas depois do nome: periodicidade `w-24` (`text-muted-foreground`) e distância `w-24` (tom da tabela `TOM_DA_DISTANCIA`); as duas `hidden md:block`.
- Valor à direita numa coluna `md:w-28` alinhada à direita; abaixo do `md`, sob o valor, `dataComDia` + " · " + distância (só a distância leva o tom).
- Sai o `DateTile` e o import dele. O nome acessível da linha continua o de hoje.
- Esqueleto: trocar `DateTileSkeleton` pelo `Skeleton` de forma de ladrilho do tamanho do `ColorTile md`.

- [ ] **Step 1: Testes que falham** em `subscription-agenda.test.ts` (substituir o caso "atrasada mostra a distância e o DateTile overdue"):
  - `sem folhinha`: o HTML não contém `data-slot="date-tile"`.
  - `atrasada em destructive`: contém "atrasada há 2 dias" dentro de um elemento com `text-destructive`.
  - `colunas fixas`: a linha contém `md:w-28`, e as colunas `w-14` e `w-24` com `hidden md:block`.
  - `legenda curta no telefone`: contém "Mensal · ••3063" (fixture com cartão `last_four: "3063"`) e "qua, 2 dez" para `next_billing_date` 2026-12-02 com hoje 2026-11-28.
  - `nome trunca`: o nome está num elemento com `truncate`.
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-agenda.test.ts` → FAIL.
- [ ] **Step 3:** Implementar a forma acima e o esqueleto.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS e `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): linha em colunas no desktop e leve no telefone`

---

### Task 3: Conferência no navegador (controlador)

- [ ] Abrir `http://localhost:3000/subscriptions` (servidor do dono, `preview_start dev-attach`), desktop e 375px, claro e escuro, só leitura.
- [ ] Medir com `getBoundingClientRect` que as colunas (data, periodicidade, distância, valor) têm o mesmo `left` em todas as linhas e grupos, e que o valor termina no mesmo `right`.
- [ ] Comparar com o mockup lado a lado; corrigir diferenças pela Task 2 (fix loop).
- [ ] `graphify update .`
