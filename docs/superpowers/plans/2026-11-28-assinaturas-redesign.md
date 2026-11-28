# Assinaturas — reconstrução da tela · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a tabela de `/subscriptions` por uma lista ordenada pela próxima cobrança (mockup A1) e refazer o detalhe com as barras das últimas cobranças (mockup D2), tudo no design system atual.

**Architecture:** A lógica (data da cobrança, grupos, distância, periodicidade, mudança de preço, filtro, estado da URL) vira funções puras testadas em `src/lib/subscriptions/agenda.ts`. A tela compõe peças do design system em componentes de `src/components/subscriptions/` (linha, agenda, barra, detalhe). O `page-client.tsx` só liga dados, URL e diálogos. Sem migração.

**Tech Stack:** Next (versão do projeto: ler `node_modules/next/dist/docs/` antes de mexer em rota), React, TanStack Query, Supabase, Tailwind v4, Vitest, Heroicons.

**Spec:** `docs/superpowers/specs/2026-11-28-assinaturas-redesign-design.md`. Mockups: `docs/design/assinaturas/layout-opcoes.html` (seção **A1**) e `docs/design/assinaturas/detalhe-opcoes.html` (seção **D2**). Quem implementa lê o spec e abre o mockup da sua tarefa.

## Global Constraints

- Ler o `AGENTS.md` inteiro antes da primeira tarefa. Ele vence qualquer hábito: componente não nasce em `src/app/`, zero literais de cor e medida, Heroicons pelo tamanho, `Form` para formulário, raio da escala (`rounded-surface`, `rounded-row`, `rounded-row-lg`…), par de ações `primary` + `tertiary`, `secondary` sozinho, `--space-block` entre barra e lista.
- Antes de cada tarefa de UI: `npm run ds:catalog`. Depois: `npm run ds:audit -- <arquivos da tarefa>` limpo.
- Antes de grep no código: `graphify query "<pergunta>"` (regra do `CLAUDE.md`). Depois de mudar código: `graphify update .`.
- **Dev usa o banco de produção.** Não criar, editar, pausar nem excluir assinatura de verdade para testar. Teste de mutação só em unidade (mock) ou pedindo ao dono.
- Autorização permanente do dono: se o mockup pede algo que o design system não tem, mudar `src/components/ui/` com `registry.ts`, página em `src/app/designsystem/docs/`, `npm run ds:docs-map` e teste, na mesma tarefa. O harness pede confirmação nesses arquivos; isso é esperado.
- Sem faixa de total, anel ou resumo do mês na tela (regra "a análise mora no Painel").
- Sem seleção em lote, colunas configuráveis ou densidade.
- Parâmetros da URL: `q`, `tipo` (`despesa` | `receita`), `ordem` (`nome` | `valor`; ausente = próxima cobrança), `sub` (detalhe aberto), `new=1`.
- Grupos e cortes: "Próximos 7 dias" (hoje até hoje+7, atrasadas no topo), "Próximos 30 dias" (hoje+8 até hoje+30), "Mais tarde" (depois de hoje+30), "Pausadas" (sempre no fim, sem soma). A soma do grupo conta só `kind === "expense"`.
- Distância em `warning` a 4 dias ou menos; atrasada em `destructive` com `DateTile tone="overdue"`.
- Receita: `Badge` "Receita" e valor com sinal em `income`. Despesa: valor neutro, sem sinal.
- Verificação final de cada tarefa: `npx tsc --noEmit && npm run lint && npm run test:unit`.
- Commits pequenos, mensagem em português no estilo do repo (`feat(assinaturas): …`), terminando com a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Branch atual `finance-app-2.0`; não fazer push nem merge.

## Review Focus

1. **Assinatura com `next_billing_date` nula** → usa `start_date`; se as duas forem ilegíveis, a linha vai para "Mais tarde" sem distância, e a tela não quebra. Teste na Tarefa 1.
2. **Cobrança atrasada (data antes de hoje)** → topo de "Próximos 7 dias", "atrasada há N dias" (1 dia: "atrasada há 1 dia"). Teste na Tarefa 1.
3. **Busca com acento e maiúscula** ("netflíx", "NUBANK") acha por nome, categoria e cartão. Teste na Tarefa 1.
4. **`?sub=` de uma assinatura que não existe (ou de outra carteira)** → o detalhe não abre e o parâmetro sai da URL, sem erro. Teste na Tarefa 2 (função pura) e checagem manual na Tarefa 6.
5. **Assinatura sem cobrança ainda** → o detalhe mostra "Nenhuma cobrança caiu ainda" no lugar das barras, sem "Já pago" e sem frase de preço. Teste na Tarefa 1 (`mudancaDePreco([])` e `resumoDoPago([])`) e checagem visual na Tarefa 5.

---

## Estrutura de arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `src/lib/subscriptions/agenda.ts` (novo) | Funções puras: data, grupos, distância, periodicidade, preço, filtro, URL |
| `src/lib/subscriptions/agenda.test.ts` (novo) | Testes delas |
| `src/components/subscriptions/subscription-row.tsx` (novo) | A linha da lista (A1) |
| `src/components/subscriptions/subscription-agenda.tsx` (novo) | Os grupos com título, soma e cartão; o menu da linha |
| `src/components/subscriptions/subscriptions-toolbar.tsx` (reescrito) | Busca, tipo, ordenar; folha de filtros no telefone |
| `src/components/subscriptions/subscription-detail-sheet.tsx` (reescrito) | Detalhe D2 no `Sheet` |
| `src/components/subscriptions/subscription-charges-chart.tsx` (novo) | Barras das últimas cobranças + frase de preço + "Já pago" |
| `src/components/subscriptions/subscription-form-fields.tsx` (modificado) | Wireframes → `TransactionTypeSegment` e `CollapsibleRow` |
| `src/components/subscriptions/subscriptions-page-skeleton.tsx` (reescrito) | Esqueleto na forma nova |
| `src/app/(app)/subscriptions/page-client.tsx` (reescrito) | Liga dados, URL, cabeçalho, lista, detalhe, formulário, exclusão, CSV |
| `src/config/mobile-navigation.ts` (+ teste) | `/subscriptions` declara o filtro `"filter"` |
| `docs/JORNADAS.md`, `docs/atlas/template.html`, `docs/atlas/atlas-jornadas.html` | Jornada G8 atualizada |

---

### Task 1: Funções puras da agenda

**Files:**
- Create: `src/lib/subscriptions/agenda.ts`
- Test: `src/lib/subscriptions/agenda.test.ts`

**Interfaces:**
- Consumes: `WorkspaceSubscriptionListRow`, `CreditCard` (`@/lib/supabase`); `parseYmdLocal`, `addDaysYmd`, `daysBetweenYmd`, `compareYmd`, `formatMonthLongPtBr` (`@/lib/transaction-date`); `paymentMethodLabel` (`@/lib/payment-methods`); `subscriptionBillingIntervalLabel` (`@/components/subscriptions/subscription-form-shared`); a busca sem acento do app (`@/lib/command-filter`, a mesma do `Combobox`).
- Produces:
  - `type GrupoId = "7dias" | "30dias" | "depois" | "pausadas"`
  - `type Ordem = "proxima" | "nome" | "valor"`
  - `type TipoFiltro = "todas" | "despesa" | "receita"`
  - `dataDaCobranca(s: WorkspaceSubscriptionListRow): string | null` — `YYYY-MM-DD` de `next_billing_date ?? start_date`, `null` se ilegível.
  - `distanciaDaCobranca(ymd: string | null, hojeYmd: string): { texto: string; tom: "neutro" | "perto" | "atrasada" }`
  - `textoDaPeriodicidade(s: WorkspaceSubscriptionListRow): string`
  - `legendaDaLinha(s: WorkspaceSubscriptionListRow, cards: CreditCard[]): string`
  - `filtrarAssinaturas(rows, { q: string; tipo: TipoFiltro }, cards: CreditCard[]): WorkspaceSubscriptionListRow[]`
  - `agruparAssinaturas(rows, hojeYmd: string, ordem: Ordem): { id: GrupoId | "todas"; titulo: string; soma: number | null; itens: WorkspaceSubscriptionListRow[] }[]`
  - `mudancaDePreco(cobrancas: { amount: number; date: string }[]): string | null`
  - `resumoDoPago(cobrancas: { amount: number; date: string }[]): { total: number; quantidade: number } | null`

- [ ] **Step 1: Escrever os testes que falham** (`agenda.test.ts`, com `HOJE = "2026-11-28"` e uma fábrica `sub(over)` que preenche um `WorkspaceSubscriptionListRow` mínimo)

```ts
describe("dataDaCobranca", () => {
  it("usa next_billing_date", () => expect(dataDaCobranca(sub({ next_billing_date: "2026-12-02" }))).toBe("2026-12-02"))
  it("cai para start_date", () => expect(dataDaCobranca(sub({ next_billing_date: null, start_date: "2026-12-05" }))).toBe("2026-12-05"))
  it("ilegível é null", () => expect(dataDaCobranca(sub({ next_billing_date: null, start_date: "" }))).toBeNull())
})
describe("distanciaDaCobranca", () => {
  it.each([
    ["2026-11-28", "hoje", "perto"],
    ["2026-11-29", "amanhã", "perto"],
    ["2026-12-02", "em 4 dias", "perto"],
    ["2026-12-03", "em 5 dias", "neutro"],
    ["2027-03-14", "em 3 meses", "neutro"],
    ["2026-11-27", "atrasada há 1 dia", "atrasada"],
    ["2026-11-26", "atrasada há 2 dias", "atrasada"],
  ])("%s → %s", (ymd, texto, tom) => expect(distanciaDaCobranca(ymd, HOJE)).toEqual({ texto, tom }))
  it("sem data", () => expect(distanciaDaCobranca(null, HOJE)).toEqual({ texto: "", tom: "neutro" }))
})
// Acima de 45 dias, "em N meses" (arredondado, mínimo 2); de 31 a 45, "em 1 mês".
describe("textoDaPeriodicidade", () => {
  it("mensal", () => expect(textoDaPeriodicidade(sub({ billing_interval: "monthly", next_billing_date: "2026-12-02" }))).toBe("Mensal, todo dia 2"))
  it("bimestral", () => expect(textoDaPeriodicidade(sub({ billing_interval: "bimonthly", next_billing_date: "2026-12-15" }))).toBe("Bimestral, todo dia 15"))
  it("semanal", () => expect(textoDaPeriodicidade(sub({ billing_interval: "weekly", next_billing_date: "2026-12-02" }))).toBe("Semanal, toda quarta"))
  it("anual", () => expect(textoDaPeriodicidade(sub({ billing_interval: "yearly", next_billing_date: "2027-03-14" }))).toBe("Anual, todo 14 de março"))
})
describe("legendaDaLinha", () => {
  it("crédito com cartão", () => expect(legendaDaLinha(sub({ billing_interval: "monthly", payment_method: "credit_card", payment_credit_card_id: "c1" }), [card({ id: "c1", name: "Nubank", last_four: "4321" })])).toBe("Mensal · Nubank •• 4321"))
  it("pix", () => expect(legendaDaLinha(sub({ billing_interval: "yearly", payment_method: "pix" }), [])).toBe("Anual · Pix"))
  it("sem forma", () => expect(legendaDaLinha(sub({ billing_interval: "monthly", payment_method: null }), [])).toBe("Mensal"))
})
describe("filtrarAssinaturas", () => {
  it("busca sem acento por nome, categoria e cartão", ...)        // "netflix" acha "Netflíx"; "NUBANK" acha pelo cartão; "streaming" pela categoria
  it("tipo receita só income; despesa só expense; todas tudo", ...)
})
describe("agruparAssinaturas", () => {
  it("cortes de 7 e 30 dias, atrasada no topo, pausadas no fim", () => {
    // atrasada 2026-11-26, 2026-12-05 (hoje+7), 2026-12-06 (hoje+8), 2026-12-28 (hoje+30), 2026-12-29, pausada
    // → ["7dias": atrasada, 12-05], ["30dias": 12-06, 12-28], ["depois": 12-29], ["pausadas": pausada]
  })
  it("grupo vazio some", ...)
  it("empate de data ordena por nome pt-BR", ...)                // "Água" antes de "Zeta"
  it("soma conta só despesa; pausadas sem soma", ...)             // 21,90 + 55,90 + receita 6500 → 77.8; pausadas soma null
  it("ordem nome: um grupo 'todas' A–Z com pausadas no fim, soma null", ...)
  it("ordem valor: maior primeiro, pausadas no fim, soma null", ...)
  it("sem data vai para 'depois'", ...)
})
describe("mudancaDePreco", () => {
  // desordenada; a mudança mais recente entre as cobranças dadas é a de setembro, mesmo com novembro igual
  it("acha a mudança mais recente", () => expect(mudancaDePreco([{ amount: 55.9, date: "2026-11-02" }, { amount: 55.9, date: "2026-09-02" }, { amount: 49.9, date: "2026-08-02" }])).toBe("Subiu de R$ 49,90 para R$ 55,90 em setembro."))
  it("preço sempre igual é null", () => expect(mudancaDePreco([{ amount: 55.9, date: "2026-11-02" }, { amount: 55.9, date: "2026-10-02" }])).toBeNull())
  it("subiu na última", () => expect(mudancaDePreco([{ amount: 49.9, date: "2026-08-02" }, { amount: 55.9, date: "2026-09-02" }])).toBe("Subiu de R$ 49,90 para R$ 55,90 em setembro."))
  it("caiu na última", () => expect(mudancaDePreco([{ amount: 55.9, date: "2026-08-02" }, { amount: 49.9, date: "2026-09-02" }])).toBe("Caiu de R$ 55,90 para R$ 49,90 em setembro."))
  it("vazio ou uma cobrança", () => { expect(mudancaDePreco([])).toBeNull(); expect(mudancaDePreco([{ amount: 1, date: "2026-08-02" }])).toBeNull() })
})
describe("resumoDoPago", () => {
  it("soma e conta", () => expect(resumoDoPago([{ amount: 55.9, date: "2026-11-02" }, { amount: 49.9, date: "2026-10-02" }])).toEqual({ total: 105.8, quantidade: 2 }))
  it("vazio é null", () => expect(resumoDoPago([])).toBeNull())
})
```

Os `...` acima são casos que o implementador escreve com os dados do comentário; cada um tem as asserções ditas na linha. `mudancaDePreco` ordena as cobranças por data (a entrada não vem ordenada), anda da mais recente para trás e devolve a primeira troca de valor que achar; o mês na frase é o da cobrança em que o preço novo começou, por extenso e minúsculo. A tela passa só as cobranças que o gráfico mostra (até 6). Valores em `currencyBRL`.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/subscriptions/agenda.test.ts`
Expected: FAIL (módulo `./agenda` não existe)

- [ ] **Step 3: Implementar `src/lib/subscriptions/agenda.ts`** com as assinaturas do bloco Interfaces. `hojeYmd` é sempre parâmetro (nada de `new Date()` dentro), para os testes e para a tela passarem o dia local. Os títulos: `"Próximos 7 dias"`, `"Próximos 30 dias"`, `"Mais tarde"`, `"Pausadas"`, e `"Assinaturas"` para o grupo `"todas"`. O dia da semana e o mês saem de `Intl.DateTimeFormat("pt-BR")`, em minúsculo. A forma de pagar sai de `paymentMethodLabel`; com cartão, `"<nome> •• <last_four>"` (conferir o nome do campo dos quatro dígitos em `CreditCard`).

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/subscriptions/agenda.test.ts`
Expected: PASS

- [ ] **Step 5: Commit** — `feat(assinaturas): funções puras da agenda (grupos, distância, periodicidade, preço)`

---

### Task 2: Estado da URL

**Files:**
- Modify: `src/lib/subscriptions/agenda.ts`
- Test: `src/lib/subscriptions/agenda.test.ts`

**Interfaces:**
- Produces:
  - `type EstadoDaTela = { q: string; tipo: TipoFiltro; ordem: Ordem; sub: string | null }`
  - `lerEstadoDaTela(params: URLSearchParams): EstadoDaTela`
  - `escreverEstadoDaTela(base: URLSearchParams, estado: Partial<EstadoDaTela>): URLSearchParams` — preserva outros parâmetros (`new`), remove os que voltam ao padrão.
  - `subValido(sub: string | null, rows: WorkspaceSubscriptionListRow[]): string | null`

- [ ] **Step 1: Testes que falham**

```ts
it("lê padrões", () => expect(lerEstadoDaTela(new URLSearchParams(""))).toEqual({ q: "", tipo: "todas", ordem: "proxima", sub: null }))
it("lê valores", () => expect(lerEstadoDaTela(new URLSearchParams("q=net&tipo=receita&ordem=valor&sub=abc"))).toEqual({ q: "net", tipo: "receita", ordem: "valor", sub: "abc" }))
it("valor inválido cai no padrão", () => expect(lerEstadoDaTela(new URLSearchParams("tipo=x&ordem=y"))).toMatchObject({ tipo: "todas", ordem: "proxima" }))
it("escreve e limpa padrão, mantém new", () => expect(escreverEstadoDaTela(new URLSearchParams("new=1&tipo=receita"), { tipo: "todas", ordem: "nome" }).toString()).toBe("new=1&ordem=nome"))
it("sub inexistente é null", () => expect(subValido("zzz", [sub({ id: "a" })])).toBeNull())
it("sub existente passa", () => expect(subValido("a", [sub({ id: "a" })])).toBe("a"))
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/lib/subscriptions/agenda.test.ts` → FAIL
- [ ] **Step 3: Implementar** as três funções em `agenda.ts`.
- [ ] **Step 4: Rodar e ver passar** → PASS
- [ ] **Step 5: Commit** — `feat(assinaturas): estado da tela na URL (q, tipo, ordem, sub)`

---

### Task 3: Linha e agenda (A1)

Abrir `docs/design/assinaturas/layout-opcoes.html`, seção A1 (desktop e telefone), antes de começar.

**Files:**
- Create: `src/components/subscriptions/subscription-row.tsx`
- Create: `src/components/subscriptions/subscription-agenda.tsx`
- Test: `src/components/subscriptions/subscription-agenda.test.tsx` (Vitest + Testing Library, como os testes de componente vizinhos; se o projeto não renderiza componente em Vitest, um teste de fonte com `lerFonte` de `src/test/fonte.ts`)

**Interfaces:**
- Consumes: Task 1 (`agruparAssinaturas`, `dataDaCobranca`, `distanciaDaCobranca`, `legendaDaLinha`, `Ordem`); `DateTile`, `ColorTile`, `Item` e peças, `Badge`, `MoneyDisplay`, `Card`, `ContextMenu`, `PageSection`/`PageSectionTitle` (ou a peça de título de grupo que o catálogo indicar); `corDaCategoria` (`@/lib/tile-palette`).
- Produces:
  - `SubscriptionRow({ subscription, cards, hojeYmd, onOpen }: { subscription: WorkspaceSubscriptionListRow; cards: CreditCard[]; hojeYmd: string; onOpen: (s) => void })`
  - `SubscriptionAgenda({ rows, cards, hojeYmd, ordem, onOpen, onEdit, onToggleActive, onDelete }: { …; ordem: Ordem; onOpen/onEdit/onDelete: (s: WorkspaceSubscriptionListRow) => void; onToggleActive: (s: WorkspaceSubscriptionListRow, ativa: boolean) => void })`

Medidas do mockup A1: grupo = título à esquerda (`text-sm font-semibold text-muted-foreground`) e soma à direita em `MoneyDisplay`; um `Card` por grupo com as linhas separadas por fio (`ItemGroup variant="divided"`), 24px entre grupos; linha: `DateTile size="md"`, `ColorTile size="lg"` só `md:` para cima, nome (`font-medium`) sobre a legenda (`text-muted-foreground`, par de identidade, sem `gap`), valor sobre a distância à direita; distância `text-warning` em "perto", `text-destructive` em "atrasada"; pausada esmaecida (o estado `inactive` do `Item`, ou o equivalente que o catálogo tiver — se não tiver, criar no `Item` com registro/docs/teste) e sem distância; receita com `Badge` "Receita" (`tone="success"`, `size="sm"`) e `MoneyDisplay` com sinal em `income`. A linha inteira é o botão que chama `onOpen` (nome acessível: nome + valor + distância). Clique direito / toque longo: `ContextMenu` com Editar, Pausar ou Reativar, Excluir (`destructive`).

- [ ] **Step 1: Testes que falham**
  - `renderiza os grupos na ordem e com soma`: 3 assinaturas em datas de grupos diferentes + 1 pausada → títulos "Próximos 7 dias", "Próximos 30 dias", "Mais tarde", "Pausadas", nessa ordem; a soma de "Próximos 7 dias" mostra "R$ 77,80".
  - `atrasada mostra a distância e o DateTile overdue`: `data-tone="overdue"` no `[data-slot=date-tile]` e o texto "atrasada há 2 dias".
  - `toque chama onOpen com a assinatura`.
  - `receita mostra o selo "Receita"`.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/subscriptions/subscription-agenda.test.tsx` → FAIL
- [ ] **Step 3: Implementar** os dois componentes. Antes de JSX: `npm run ds:catalog` e mapear cada elemento do mockup para uma peça. Peça que falte: criar no design system (invariante 8).
- [ ] **Step 4: Rodar e ver passar**; depois `npm run ds:audit -- src/components/subscriptions/subscription-row.tsx src/components/subscriptions/subscription-agenda.tsx` sem violação.
- [ ] **Step 5: Commit** — `feat(assinaturas): linha e agenda por próxima cobrança`

---

### Task 4: Barra (desktop e telefone)

**Files:**
- Rewrite: `src/components/subscriptions/subscriptions-toolbar.tsx`
- Modify: `src/config/mobile-navigation.ts` (`mobileHeaderFilterFor`)
- Test: `src/config/mobile-navigation.test.ts`

**Interfaces:**
- Consumes: Task 1/2 (`TipoFiltro`, `Ordem`); `Toolbar` e peças, `SearchInput`, `Tabs`, `DropdownMenu` + `DropdownMenuRadioItem indicator="check"`, `Button`, `Sheet`, `usePageChromeFilter`.
- Produces: `SubscriptionsToolbar({ q, onQChange, tipo, onTipoChange, ordem, onOrdemChange, onNewSubscription, disabled }: { q: string; onQChange: (v: string) => void; tipo: TipoFiltro; onTipoChange: (v: TipoFiltro) => void; ordem: Ordem; onOrdemChange: (v: Ordem) => void; onNewSubscription: () => void; disabled: boolean })`. Os tipos `SubscriptionStatusFilter`, `SubscriptionSortKey` e `SubscriptionSortDir` saem.

Espelhar `src/components/bills/bills-toolbar.tsx`: `Toolbar sticky` com o mesmo `--toolbar-bleed`; no desktop, `SearchInput` ("Buscar assinatura"), `Tabs` Todas · Despesas · Receitas e o `DropdownMenu` "Ordenar" (Próxima cobrança, Nome, Valor, com o tique); "Nova assinatura" (`secondary`, ícone `PlusIcon`) na ponta direita. No telefone, o tipo e a ordem moram numa `Sheet` aberta pelo filtro do cabeçalho (`usePageChromeFilter`, `active` quando `tipo !== "todas"` ou `ordem !== "proxima"`, `disabled` quando não há assinatura); busca e "Nova assinatura" ficam na barra.

- [ ] **Step 1: Teste que falha** em `mobile-navigation.test.ts`: `expect(mobileHeaderFilterFor("/subscriptions")).toBe("filter")` (e manter o teste da tabela contra as telas que já existe passando).
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/config/mobile-navigation.test.ts` → FAIL
- [ ] **Step 3: Implementar**: acrescentar `ROUTES.SUBSCRIPTIONS` ao ramo `"filter"` de `mobileHeaderFilterFor`; reescrever a barra.
- [ ] **Step 4: Rodar e ver passar**; `npm run ds:audit -- src/components/subscriptions/subscriptions-toolbar.tsx`.
- [ ] **Step 5: Commit** — `feat(assinaturas): barra com busca, tipo e ordem; filtro no cabeçalho do telefone`

---

### Task 5: Detalhe D2

Abrir `docs/design/assinaturas/detalhe-opcoes.html`, seção D2, antes de começar.

**Files:**
- Create: `src/components/subscriptions/subscription-charges-chart.tsx`
- Rewrite: `src/components/subscriptions/subscription-detail-sheet.tsx`
- Test: `src/components/subscriptions/subscription-detail-sheet.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`dataDaCobranca`, `distanciaDaCobranca`, `textoDaPeriodicidade`, `legendaDaLinha`, `mudancaDePreco`, `resumoDoPago`); `Sheet`/`SheetContent` + cromagem do `Dialog` (`DialogHeader`, `DialogHeaderRow`, `DialogBody`, `DialogFooter`, `DialogCloseButton`); `ChartBars` (`partial`, `yAxis={false}`, `grid={false}`, `barMax`); `DateTile`, `ColorTile`, `MoneyDisplay`, `DescriptionList` ou `Item` em linhas, `Switch`, `DropdownMenu`, `Button`; a consulta de cobranças que o arquivo atual já faz (`transactions`: `id, amount, date` por `subscription_id`).
- Produces:
  - `SubscriptionChargesChart({ cobrancas, proxima, cor }: { cobrancas: { amount: number; date: string }[]; proxima: { amount: number; date: string } | null; cor: string })`
  - `SubscriptionDetailSheet` mantém as props de hoje (`subscription`, `open`, `onOpenChange`, categorias, cartões, `saving`, `onSave`, `launchInEditMode`, `onLaunchEditConsumed`, `onDelete`, `onActiveChange`, `activeToggleSaving`) e troca `txSummaryLine` por `cards: CreditCard[]` e `hojeYmd: string`.

Conteúdo, de cima para baixo (spec, seção "Detalhe (D2)"): ⋯ (Editar, Excluir) e ×; identidade centrada (`ColorTile size="2xl"`, nome em `font-display` como o título de página, valor grande com "/mês", "/ano", "/semana" ou "/bimestre"); bloco "Próxima cobrança" (`DateTile`, "Próxima cobrança: quarta, 2 dez", "em 4 dias · cai no cartão Nubank •• 4321"; fundo `bg-warning-muted` quando "perto", `bg-muted` senão; pausada: "Pausada — não há próxima cobrança"); "Últimas cobranças" com o link "Ver em Transações" (`/transactions?sub=<id>`) e o `SubscriptionChargesChart` (até 6 barras + a próxima em `partial`; cor da barra mais recente = a cor da categoria via `tileVividColor(tileColorFor(cor))`, as outras neutras; frase de `mudancaDePreco` em `text-warning-muted-foreground`; "Já pago: R$ X em N cobranças"; sem cobrança: "Nenhuma cobrança caiu ainda."); "Detalhes" em linhas (Ativa com `Switch`, Periodicidade com `textoDaPeriodicidade`, Categoria, Forma de cobrança, Desde = mês e ano de `start_date`); Observações se houver; rodapé `FormActions`/`DialogFooter` com **Editar** (`primary`) e **Pausar**/**Reativar** (`tertiary`). O modo de edição dentro da folha continua como hoje.

- [ ] **Step 1: Testes que falham**
  - `mostra próxima cobrança e distância` (Netflix, `next_billing_date` 2026-12-02, hoje 2026-11-28 → "em 4 dias").
  - `sem cobranças mostra o vazio e não mostra "Já pago"`.
  - `com aumento mostra a frase` (49,90 → 55,90).
  - `pausada não mostra data e o rodapé diz Reativar`.
  (Mockar a consulta do Supabase como os testes vizinhos fazem; se não houver padrão de mock, extrair a consulta para um hook `useCobrancasDaAssinatura(id)` e mockar o hook.)
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/subscriptions/subscription-detail-sheet.test.tsx` → FAIL
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar**; `npm run ds:audit -- src/components/subscriptions/subscription-detail-sheet.tsx src/components/subscriptions/subscription-charges-chart.tsx`.
- [ ] **Step 5: Commit** — `feat(assinaturas): detalhe com próxima cobrança e barras das últimas cobranças`

---

### Task 6: A página

**Files:**
- Rewrite: `src/app/(app)/subscriptions/page-client.tsx`
- Rewrite: `src/components/subscriptions/subscriptions-page-skeleton.tsx`
- Keep: `src/app/(app)/subscriptions/page.tsx` e `loading.tsx` (já usam `AdiarMontagem` e o esqueleto)

**Interfaces:**
- Consumes: Tasks 1–5; `useSubscriptionsPageBundle`; `SubscriptionFormDialog`; mutations de `@/lib/subscriptions/mutations` (sem mudança); `PageHeader collapse` + `PageHeaderTitle asChild` + `PageHeaderActions`; `toCsv`/`downloadCsv` (`@/lib/data-table/csv`); o `AlertDialog` de exclusão de hoje (só o modo `single` fica).
- Produces: a tela.

O que muda em relação ao arquivo de hoje: sai o `DataTable`, a seleção, a exclusão em lote, `PaginationState`, `SortingState` e o `?status`/`?sort`/`?page`; entra o estado de `lerEstadoDaTela`/`escreverEstadoDaTela` (gravar com `router.replace(…, { scroll: false })`; trocar de carteira zera `q`, `tipo`, `ordem` e `sub`). `hojeYmd = localYmdFromDate(new Date())`, calculado uma vez por render. `?sub=` abre o detalhe quando `subValido` acha a linha; se não acha (depois do carregamento), remove o parâmetro. Abrir uma linha escreve `sub`; fechar o detalhe o apaga. `?new=1` continua abrindo o formulário (manter o efeito de hoje).

Cabeçalho (desktop): `PageHeader collapse` com "Assinaturas" (`<p aria-hidden>` + o `<h1>` da barra, como as telas revisadas); `PageHeaderActions`: ⋯ `tertiary` (`icon-md`) com "Exportar CSV" e "Nova assinatura" `secondary` na ponta direita. No telefone a barra é a da Task 4. CSV: colunas Nome, Tipo, Valor, Periodicidade, Próxima cobrança, Categoria, Forma, Status; arquivo `assinaturas.csv`; só as linhas filtradas.

Vazios: nenhuma assinatura → o `EmptyStateGhost` de hoje com "Nova assinatura"; filtro/busca sem resultado → `EmptyStateIcon variant="stack"` + "Limpar filtros" (zera `q` e `tipo`). Erro de carga: o `CardMessage` de hoje.

Esqueleto: `PageHeaderSkeleton` (no desktop), `ToolbarSkeleton`, e dois grupos (título + 3 e 2 linhas com `Skeleton shape="tile"` do tamanho do `DateTile`, duas linhas de texto e o valor), dentro de `SkeletonGroup`.

- [ ] **Step 1: Teste que falha** — em `src/lib/subscriptions/agenda.test.ts`, nada novo; aqui o teste é de tela: atualizar `e2e/assinaturas.authenticated.spec.ts` para esperar o título "Assinaturas" e um grupo ("Próximos 7 dias" ou o vazio "Cadastre suas assinaturas"). Rodar `npx tsc --noEmit` e ver falhar pelos tipos que saíram da barra (`SubscriptionStatusFilter`…) — é o sinal de que o arquivo antigo ainda está ligado.
- [ ] **Step 2: Reescrever `page-client.tsx` e o esqueleto.**
- [ ] **Step 3: Verificar** — `npx tsc --noEmit && npm run lint && npm run test:unit` → PASS; `npm run ds:audit -- "src/app/(app)/subscriptions" src/components/subscriptions` sem violação.
- [ ] **Step 4: Ver no navegador** — `preview_start` com `dev-attach` (o servidor do dono em :3000); abrir `/subscriptions` no desktop e a 375px (`resize_window` mobile), nos dois temas; abrir um detalhe, conferir que a URL ganha `?sub=` e que voltar fecha; abrir `/subscriptions?sub=inexistente` e ver o parâmetro sumir; ler o console sem erro. **Não salvar, pausar nem excluir nada** (banco de produção).
- [ ] **Step 5: Commit** — `feat(assinaturas): tela por próxima cobrança, sem tabela`

---

### Task 7: Formulário sem wireframes

**Files:**
- Modify: `src/components/subscriptions/subscription-form-fields.tsx`
- Modify: `src/components/wireframe/receita-recorrente-wireframe.tsx` — apagar se nenhum outro arquivo o importar depois desta tarefa (`ReceitaRecorrenteMarcador` saiu da lista na Task 6); ajustar `src/components/wireframe/conta-wireframes.test.ts` se ele cobra o arquivo apagado.
- Keep: `src/components/wireframe/conta-ou-assinatura-wireframe.tsx` (Contas a pagar ainda usa).
- Test: `src/components/subscriptions/subscription-form-shared.test.ts` (continua passando, sem mudança de regra)

**Interfaces:**
- Consumes: `TransactionTypeSegment` (`src/components/transactions/transaction-type-segment.tsx`, ver como `transacoes-toolbar`/o formulário de lançamento o usa), `CollapsibleRow`.
- Produces: nada novo; mesmos campos e payload.

- [ ] **Step 1:** Trocar o seletor "Receita recorrente" pelo `TransactionTypeSegment` restrito a Despesa · Receita; trocar o bloco "Conta ou assinatura?" por uma `CollapsibleRow` fechada no topo ("Conta ou assinatura?"), com a explicação de hoje e o link "Nova conta a pagar" para `/bills?new=1`.
- [ ] **Step 2: Verificar** — `npx vitest run src/components/subscriptions src/components/wireframe` → PASS; `npm run ds:audit -- src/components/subscriptions/subscription-form-fields.tsx`; abrir "Nova assinatura" no navegador, alternar Despesa/Receita (o cartão some na receita, as categorias trocam) e **cancelar sem salvar**.
- [ ] **Step 3: Commit** — `refactor(assinaturas): formulário no design system, sem wireframes`

---

### Task 8: Jornada e Atlas

**Files:**
- Modify: `docs/JORNADAS.md` (§8 Assinaturas: fluxograma, tabela de regras, lacuna 5 corrigida; §5b se o "Ver origem: assinatura" é citado)
- Modify: `docs/atlas/template.html` (a jornada G8, lacunas, apêndice de rotas, data e contagens da capa)
- Regenerate: `docs/atlas/atlas-jornadas.html`

- [ ] **Step 1:** Atualizar o §8: lista por próxima cobrança com grupos; filtros `q`/`tipo`/`ordem`; detalhe por `?sub=`; o "Ver origem: assinatura" do lançamento agora abre o detalhe; sem seleção em lote nem exclusão em lote; Exportar no ⋯; menu da linha (Editar, Pausar/Reativar, Excluir); formulário sem wireframes. Tabela "Estado na URL" e "Tabela" reescritas. Diagramas com `%%{init}%%` e sem ids reservados.
- [ ] **Step 2:** Espelhar no `template.html`.
- [ ] **Step 3:** `python3 docs/atlas/build.py` → gera `docs/atlas/atlas-jornadas.html` sem erro.
- [ ] **Step 4:** (Sessão principal, que tem a ferramenta Artifact) Republicar `docs/atlas/atlas-jornadas.html` no URL do Atlas (`https://claude.ai/artifact/1N43LFYP1YSVsWaRMaNTRL`). Subagente sem a ferramenta: deixar anotado no relatório que o Atlas ficou para a sessão principal.
- [ ] **Step 5: Commit** — `docs(jornadas): assinaturas por próxima cobrança e detalhe por ?sub=`

---

### Task 9: Passada visual contra o mockup

Fica com a sessão principal ou um modelo forte.

- [ ] **Step 1:** Screenshots da tela real (desktop ≥1280 e 375px, claro e escuro): lista com dados, lista vazia de filtro, detalhe com cobranças, detalhe de assinatura pausada.
- [ ] **Step 2:** Pôr cada uma ao lado do mockup A1/D2 e listar as diferenças (alturas, corpos de texto, espaçamentos, cores, raios).
- [ ] **Step 3:** Corrigir cada diferença (no design system quando for peça) e repetir Step 1 até não sobrar diferença que o mockup não justifique.
- [ ] **Step 4:** `graphify update .`; `npx tsc --noEmit && npm run lint && npm run test:unit` → PASS.
- [ ] **Step 5: Commit** — `fix(assinaturas): acabamento contra o mockup`
