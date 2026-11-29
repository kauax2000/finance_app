# Assinaturas: a grade de cartões · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nas ordens planas (criação, nome, valor) a agenda de Assinaturas mostra uma grade de cartões no lugar das linhas; com "Próxima cobrança" seguem os grupos em linhas.

**Architecture:** Um componente novo `SubscriptionCard` (em `src/components/subscriptions/`, composto do `Card` do DS) e o ramo `g.id === "todas"` da `SubscriptionAgenda` passa a montar a grade com ele; o esqueleto da página vira a grade (a ordem padrão é a de criação).

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`renderToStaticMarkup`, `lerFonte`/`semComentarios`).

**Spec:** `docs/superpowers/specs/2026-11-29-assinaturas-grade-design.md` · mockup `docs/design/assinaturas/lista-criacao-opcoes.html` (C original).

## Global Constraints

- Cartão: `Card` do DS com `interactive` e `asChild` sobre um `<button type="button">` que chama `onOpen(s)`; mesmo nome acessível da `SubscriptionRow` de hoje (reusar a função/lógica dela). Pausada: `inactive` do `Card`.
- Conteúdo, de cima para baixo: (1) `ColorTile size="md"` da categoria (o mesmo da `SubscriptionRow`) + nome (`truncate`) + `Badge tone="income"` "Receita" quando receita; (2) `MoneyDisplay` do valor (receita com sinal e `income`, como a linha) num corpo grande (`text-xl font-semibold`) seguido de `sufixoDaPeriodicidade(s.billing_interval)` em `text-sm text-muted-foreground`; (3) pé com `dataCurta(dataDaCobranca(s))` à esquerda e a distância (`distanciaDaCobranca`) à direita com os tons de hoje (`perto` → `text-warning-muted-foreground`, `atrasada` → `text-destructive`); pausada mostra "Pausada" no lugar da distância.
- Menu: o mesmo `ContextMenu` (Editar, Pausar/Reativar, Excluir) que envolve a linha hoje, agora envolvendo o cartão.
- Grade: `grid gap-3 md:grid-cols-2 lg:grid-cols-3` (uma coluna no telefone). Só no ramo `g.id === "todas"`; os grupos (`ordem="proxima"`) seguem com `SubscriptionRow`.
- Esqueleto: `SubscriptionsPageSkeleton` mostra a grade (6 cartões de esqueleto na forma do cartão: ladrilho, nome, valor, pé), no lugar das linhas.
- `AGENTS.md`: tokens, raio da escala (o `Card` já dá), Heroicons pelo tamanho, nada de estilo cru. Dev usa o banco de produção: não gravar dados.
- Docs: `docs/JORNADAS.md` §8 e `docs/atlas/template.html` trocam "um cartão só" da lista plana por "grade de cartões" e ganham a data na capa ("29 nov 2026 · nas ordens criação, nome e valor, a lista de Assinaturas vira uma grade de cartões; "); `python3 docs/atlas/build.py`. Não republicar.
- Verificação: `npx tsc --noEmit 2>&1 | grep -v "^\.next/"` (vazio), `npx eslint src/components/subscriptions`, `npx vitest run src/components/subscriptions src/lib/subscriptions`, `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (nunca `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`, `docs/design/painel/`; a pasta também tem, ainda sem commit, a ordem por criação em `src/lib/subscriptions/agenda.ts`, `agenda.test.ts`, `subscriptions-toolbar.tsx`, `page-client.tsx`, `docs/JORNADAS.md`, `docs/atlas/*` e o mockup — **o controlador faz o commit delas antes da Task 1**). Sem push.

## Review Focus

1. **Nome longo** ("Plano de saúde Temaki" e maiores): corta com "…" sem empurrar o selo nem o cartão. Teste de classe na Task 1.
2. **Receita:** selo "Receita" e valor em `income` com sinal. Teste na Task 1.
3. **Pausada:** esmaecida, "Pausada" no pé, sem distância. Teste na Task 1.
4. **Atrasada:** distância em `text-destructive`. Teste na Task 1.
5. **Com "Próxima cobrança"** a agenda segue em linhas e grupos (não vira grade). Teste na Task 2.

---

### Task 1: O cartão da assinatura

**Files:**
- Create: `src/components/subscriptions/subscription-card.tsx`, `src/components/subscriptions/subscription-card.test.ts`

**Interfaces:**
- Produces: `SubscriptionCard({ subscription, cards, hojeYmd, onOpen }: { subscription: WorkspaceSubscriptionListRow; cards: CreditCard[]; hojeYmd: string; onOpen: (s: WorkspaceSubscriptionListRow) => void })` — mesma forma de props da `SubscriptionRow`, para o `ContextMenuTrigger asChild` funcionar igual (repassar `...props`/ref ao botão como a linha faz).

- [ ] **Step 1: Testes que falham** (`renderToStaticMarkup`, fábrica de assinatura como em `subscription-agenda.test.ts`, hoje 2026-11-28):
  - despesa mensal "Jiu Jitsu", R$ 273, próxima 2026-12-02: contém `data-slot="card"`, `data-slot="color-tile"`, "Jiu Jitsu", "/mês", "2 dez", "em 4 dias" dentro de elemento com `text-warning-muted-foreground`;
  - nome num elemento com `truncate`;
  - receita: contém "Receita" e classe `text-income`;
  - pausada: contém "Pausada", não contém "em ", e o cartão tem o atributo/estado de inativo do `Card`;
  - atrasada (próxima 2026-11-26): "atrasada há 2 dias" num elemento com `text-destructive`;
  - o raiz é `<button type="button"` com o mesmo `aria-label` que a `SubscriptionRow` gera para a mesma assinatura.
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-card.test.ts` → FAIL.
- [ ] **Step 3:** Implementar conforme os Global Constraints (reusar da `SubscriptionRow` a lógica de nome acessível, ladrilho e valor — extrair um helper compartilhado no mesmo arquivo da linha se precisar, sem duplicar).
- [ ] **Step 4:** Verificação dos Global Constraints → PASS.
- [ ] **Step 5: Commit** — `feat(assinaturas): o cartão da assinatura para a grade`

---

### Task 2: A grade na agenda, o esqueleto e as docs

**Files:**
- Modify: `src/components/subscriptions/subscription-agenda.tsx`, `src/components/subscriptions/subscriptions-page-skeleton.tsx`, `docs/JORNADAS.md`, `docs/atlas/template.html`, `docs/atlas/atlas-jornadas.html` (gerado)
- Test: `src/components/subscriptions/subscription-agenda.test.ts`

**Interfaces:**
- Consumes: `SubscriptionCard` (Task 1).

- [ ] **Step 1: Testes que falham:**
  - `ordem: "criacao"` com 3 assinaturas: o HTML tem 3 `data-slot="card"` dentro de um elemento com `lg:grid-cols-3`, e nenhum `data-slot="item"`;
  - `ordem: "proxima"`: o HTML segue com os títulos dos grupos e `data-slot="item"`, sem a grade;
  - esqueleto: a fonte de `subscriptions-page-skeleton.tsx` contém `lg:grid-cols-3`.
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-agenda.test.ts` → FAIL.
- [ ] **Step 3:** Implementar a grade no ramo `"todas"` (mesmo `ContextMenu` por cartão), o esqueleto e as docs.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): grade de cartões nas ordens criação, nome e valor`

---

### Task 3: Conferência e Atlas (controlador)

- [ ] `http://localhost:3000/subscriptions` (ordem de criação) desktop, 820px e 375px, sem salvar: grade 3/2/1 colunas, nome longo cortado, toque abre o detalhe; Ordenar › Próxima cobrança volta às linhas em grupos.
- [ ] Republicar o Atlas e `graphify update .`.
