# A folha de detalhe da assinatura · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A folha de detalhe da assinatura ganha o topo do lançamento (T1), a próxima cobrança com contorno (P3), as barras com a cor da categoria e o mês que faltou (B2), Detalhes com links (D2) e as ações só no ⋯.

**Architecture:** Três peças: a conta das faltas e as frases em `src/lib/subscriptions/agenda.ts`; o gráfico `SubscriptionChargesChart` refeito com as faltas; e o `SubscriptionDetailBody` remontado seção por seção, sem rodapé.

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`renderToStaticMarkup`, `lerFonte`/`semComentarios`).

**Spec:** `docs/superpowers/specs/2026-11-29-detalhe-assinatura-design.md` · mockups `docs/design/assinaturas/detalhe-{topo,proxima,cobrancas-4,detalhes,acoes}.html` · referência do topo: `src/components/transactions/transaction-detail-sheet.tsx` ~l.476-540.

## Global Constraints

- Copiar o que já existe, sem inventar: o topo e os chips (`Badge size="md" tone="neutral"`, o ponto da categoria com `tile-vivid [--badge-dot:var(--tile-surface)]` e `--tile-color`) vêm da folha do lançamento; o gráfico é o `ChartBars`; as ações do ⋯ saem de `acoesDaAssinatura` (`subscription-actions.tsx`).
- Textos exatos: "próxima cobrança" (legenda da P3), "Pausada" + "Não há próxima cobrança", "Sem data da próxima cobrança", "Já pago" / "Já recebido" + "· N cobrança(s)", "Cartão não encontrado", "Categoria", "Cartão", "Observação", "N cobranças não caíram", "<data curta> sem cobrança", "<Subiu|Caiu> R$ X em <mês por extenso>".
- `AGENTS.md`: tokens, raio da escala, Heroicons pelo tamanho, `type="button"` em todo botão, um `primary` por tela (a folha passa a não ter nenhum). Dev usa o banco de produção: não gravar dados.
- Verificação: `npx tsc --noEmit 2>&1 | grep -v "^\.next/"` (vazio), `npx eslint src/components/subscriptions src/lib/subscriptions`, `npx vitest run src/components/subscriptions src/lib/subscriptions`, `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (nunca `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`, `docs/design/painel/`, nem os três `*-detail-sheet.tsx` / `dashboard-payment-event-preview-sheet.tsx` da mudança das folhas flutuantes, que o controlador commita antes). Sem push.

## Review Focus

1. **Assinatura nova sem cobranças:** nenhuma falta, nenhuma frase, o vazio "Nenhuma cobrança caiu ainda." continua. Teste na Task 1 e na Task 3.
2. **Data esperada recente (até 5 dias):** não vira falta. Teste na Task 1.
3. **Frequência não mensal (anual, semanal):** a falta segue o passo da frequência (`advanceBilling`/`rewindBilling`), sem acusar meses do meio. Teste na Task 1.
4. **Pausada:** o ⋯ mostra "Reativar"; a P3 diz "Pausada"; nenhuma falta é calculada. Teste na Task 1 e na Task 3.
5. **Sem categoria e forma que não é cartão:** sem as linhas de Detalhes correspondentes; sem nenhuma, a seção some. Teste na Task 3.

---

### Task 1: As faltas e as frases das cobranças

**Files:**
- Modify: `src/lib/subscriptions/agenda.ts`
- Test: `src/lib/subscriptions/agenda.test.ts`

**Interfaces:**
- Produces:
  - `faltasDaAssinatura(s: WorkspaceSubscriptionListRow, cobrancas: { amount: number; date: string }[], hojeYmd: string): string[]` — as datas esperadas (`YYYY-MM-DD`, crescentes) sem cobrança.
  - `fraseDaFalta(faltas: string[]): string | null` — "2 ago sem cobrança" · "2 ago e 2 set sem cobrança" · "3 cobranças não caíram" · `null` sem falta.
  - `mudancaDePreco(cobrancas)` passa a devolver "Subiu R$ 3,00 em julho" / "Caiu R$ 6,00 em setembro" (diferença com `currencyBRL`, mês por extenso, sem ponto final); `null` como hoje.

- [ ] **Step 1: Testes que falham** (`hoje = "2026-11-28"`, mensal âncora dia 2, `next_billing_date: "2026-12-02"`):
  - cobranças em 02/06, 02/07, 02/09, 02/10, 02/11 → `["2026-08-02"]`.
  - sem cobranças → `[]`; pausada (`is_active: false`) → `[]`.
  - nada antes da primeira cobrança: cobranças só de 02/10 e 02/11 → `[]`.
  - cobrança caída fora do dia (05/08 em vez de 02/08) cobre agosto → `[]` (vale a cobrança a menos de meio período da data esperada).
  - tolerância: com `hoje = "2026-11-05"` e cobranças 02/09, 02/10 (nenhuma em 02/11) → `[]`; com `hoje = "2026-11-08"` → `["2026-11-02"]`.
  - anual (âncora 02/03, cobranças 02/03/2025 e 02/03/2026) → `[]`.
  - `fraseDaFalta`: `[]`→`null`; `["2026-08-02"]`→`"2 ago sem cobrança"`; dois → `"2 ago e 2 set sem cobrança"`; três → `"3 cobranças não caíram"`.
  - `mudancaDePreco`: ajustar os testes existentes para `"Subiu R$ 6,00 em setembro"` / `"Caiu R$ 6,00 em setembro"` (os valores de hoje: 49,90 → 55,90).
- [ ] **Step 2:** `npx vitest run src/lib/subscriptions/agenda.test.ts` → FAIL.
- [ ] **Step 3:** Implementar. As datas esperadas saem da âncora (`subscriptionAnchor`, `subscriptionAnchorDay`) andando com `rewindBilling` até a primeira cobrança (exclusive) — o mesmo passo de `expandSubscriptionChargesInYmdRange` (`src/lib/subscription-billing-projection.ts`). Conta só data esperada `> primeira cobrança` e `<= hoje − 5 dias`. Uma cobrança cobre a data se a distância for menor que meio período em dias (semanal: 3; quinzenal: 7; por mês: `15 × meses`). A data curta é `dataCurta`.
- [ ] **Step 4:** `npx vitest run src/lib/subscriptions` → PASS.
- [ ] **Step 5: Commit** — `feat(assinaturas): as cobranças que faltaram e a frase do preço`

---

### Task 2: As barras com a cor da categoria e as faltas

**Files:**
- Modify: `src/components/subscriptions/subscription-charges-chart.tsx`
- Test: `src/components/subscriptions/subscription-charges-chart.test.ts` (novo)

**Interfaces:**
- Consumes: `faltasDaAssinatura`, `fraseDaFalta`, `mudancaDePreco` (Task 1).
- Produces: `SubscriptionChargesChart({ cobrancas, faltas, valorEsperado, cor }: { cobrancas: { amount: number; date: string }[]; faltas: string[]; valorEsperado: number; cor: string })` — sem `proxima`.

- [ ] **Step 1: Testes que falham** (`renderToStaticMarkup`):
  - com faltas `["2026-08-02"]` e cobranças de jun–nov (menos ago): a frase `"2 ago sem cobrança"` num elemento com `text-warning-muted-foreground`, e, depois de `" · "`, `"subiu R$ 3,00 em julho"` (com a falta antes, a mudança começa em minúscula) num elemento com `text-muted-foreground`.
  - só mudança de preço: `"Subiu R$ 3,00 em julho"`; nem falta nem mudança: nenhuma frase.
  - o `label` do gráfico (nome acessível) contém `"ago sem cobrança"` e não contém o valor dessa barra junto de "ago".
  - a frase mora num elemento com recuo (`px-4`).
  - fonte: `tooltip={false}`, `valueLabels="selected"`, `partial=` e nenhuma referência a `proxima`.
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-charges-chart.test.ts` → FAIL.
- [ ] **Step 3:** Implementar. As entradas são cobranças ∪ faltas (a falta com `valorEsperado`, só para ter altura), por data, as 6 últimas; rótulos por `rotulosDasBarras`; `partial` = rótulos das faltas; `selected` = rótulo da última cobrança paga; `selectedColor` como hoje; a cor da série (`CONFIG.valor.color`) é a mesma cor da categoria mais clara: `color-mix(in oklab, <cor do ladrilho> 40%, transparent)`. `yAxis={false} grid={false} barMax={48} tooltip={false}`. Embaixo das barras, a frase (`px-4 pb-3`, `text-sm`).
- [ ] **Step 4:** Verificação dos Global Constraints → PASS.
- [ ] **Step 5: Commit** — `feat(assinaturas): as barras na cor da categoria, com o mês que faltou`

---

### Task 3: A folha remontada, as docs da jornada

**Files:**
- Modify: `src/components/subscriptions/subscription-detail-body.tsx`, `src/components/subscriptions/subscription-detail-sheet.tsx` (só se precisar repassar algo), `docs/JORNADAS.md` (§8), `docs/atlas/template.html`, `docs/atlas/atlas-jornadas.html` (gerado)
- Test: `src/components/subscriptions/subscription-detail-sheet.test.ts`

**Interfaces:**
- Consumes: `SubscriptionChargesChart` (Task 2), `faltasDaAssinatura` (Task 1), `acoesDaAssinatura` (`subscription-actions.tsx`).
- `SubscriptionDetailBodyProps` não muda (os callbacks de hoje alimentam o ⋯).

- [ ] **Step 1: Testes que falham** (reescrever os de hoje para o desenho novo):
  - topo: o título não tem `page-title`; a legenda contém `"Mensal, todo dia 2 · desde março de 2024"`; chips com `"Nubank •• 4321"` e (com categoria `{ name: "Kauã", … }`) `"Kauã"`; sem categoria, o chip `"Sem categoria"`.
  - P3: `"Quarta, 2 dez"`, `"em 4 dias"` num elemento com `text-warning-muted-foreground`, `"próxima cobrança"`; **não** contém `"cai no cartão"` nem `bg-warning-muted`; pausada: `"Pausada"` e `"Não há próxima cobrança"`.
  - cobranças: com 3 cobranças, `"Já pago"` e `"· 3 cobranças"` e o total; receita diz `"Já recebido"`; sem cobranças, `"Nenhuma cobrança caiu ainda."` e sem `"Já pago"`.
  - Detalhes: com categoria, um link `href="/categories/<id>"` com "Categoria"; no cartão, `href="/credit-cards/c1"` com "Cartão"; com `notes`, "Observação" e o texto; sem categoria, forma `pix` e sem notas → nenhuma ocorrência de `"Detalhes"`; cartão apagado → `"Cartão não encontrado"` com `href="/credit-cards"`.
  - sem rodapé: nenhum `data-slot="dialog-footer"`, nenhum `"Ativa"`, nenhum `role="switch"`.
  - fonte: o ⋯ monta os itens com `acoesDaAssinatura(`.
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-detail-sheet.test.ts` → FAIL.
- [ ] **Step 3:** Implementar:
  - Topo e chips copiados da folha do lançamento. Legenda `Caption`: `textoDaPeriodicidade(s)` + `" · desde "` + `formatTransactionMonthYearPtBr(s.start_date)`. O chip do cartão é `CreditCardIcon` + `"<nome> •• <final>"`; nas outras formas, `BanknotesIcon` + `paymentMethodLabel`; sem forma, sem chip.
  - P3: `Card` (contorno padrão) com `DateTile` e o título com a primeira letra maiúscula de `textoDaData`.
  - As cobranças num `Card padding="none"` com o gráfico e o pé no `CardFooter` ("Já pago · N cobranças" à esquerda, total à direita). `faltas` = `faltasDaAssinatura(s com o ativo otimista, ultimas, hojeYmd)`; `valorEsperado` = `s.amount`.
  - Detalhes: `Card padding="none"` + `ItemGroup variant="divided"`, linhas `Item asChild` sobre `Link` com `ItemChevron` (Categoria com `ColorTile size="xs"`; Cartão); Observação como linha sem link.
  - Ações: o `DropdownMenu` do ⋯ com os itens de `acoesDaAssinatura({ ...s, is_active: ativa }, { onEdit: onEditar, onToggleActive: (_, v) => onAtivaChange(v), onDelete: onExcluir })` (o "alternar" desabilitado com `activeToggleSaving`; "excluir" com `variant="destructive"`). Sem `DialogFooter`.
  - Docs: `docs/JORNADAS.md` §8 (a folha abre o detalhe da categoria e o do cartão; Editar e Pausar/Reativar moram no ⋯, sem rodapé) e `docs/atlas/template.html` (mesma jornada; data da capa "29 nov 2026 · a folha da assinatura leva ao detalhe da categoria e do cartão, e as ações moram no ⋯; "); `python3 docs/atlas/build.py`. Não republicar.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): a folha de detalhe seção por seção (topo, próxima, barras, detalhes, ⋯)`

---

### Task 4: Conferência (controlador)

- [ ] `http://localhost:3000/subscriptions`, abrir Jiu Jitsu: desktop e 375px, claro e escuro. Topo, P3, barras, Detalhes, ⋯ (só abrir o menu; sem salvar, pausar nem excluir). Tocar em Categoria e Cartão abre as telas e fecha a folha.
- [ ] Republicar o Atlas; `graphify update .`.
