# O cartão sem compras: primeiros passos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Na grade de Cartões do desktop, o cartão sem compras mostra dois passos clicáveis — lançar a primeira compra (com o cartão já escolhido) e cadastrar o limite — no lugar da barra vazia.

**Architecture:** Task 1 abre o lançamento com um cartão escolhido: `openTransactionCreate(mode, { cartaoId })` → `TransactionFormDialog cartaoInicial` → `useTransactionForm` põe `credit_card` + o id nos valores iniciais (e na fotografia). Task 2 calcula `semCompras` em `montarCartoesDaLista` e troca a ficha pelos passos em `CartaoDaGrade`, que vira `Card` + `CardLink`.

**Tech Stack:** React 19, Next 16, Tailwind v4, Heroicons, vitest (render estático e regex no fonte com `lerFonte`).

**Spec:** `docs/superpowers/specs/2026-12-04-cartao-vazio-primeiros-passos-design.md`

## Global Constraints

- Passo 1: título "Lançar a primeira compra", frase "Para a fatura começar a contar". Passo 2: "Cadastrar o limite", frase "Para ver quanto ainda dá para gastar". Nesta ordem.
- Passo feito (só o do limite pode estar feito): tique num círculo cheio, título riscado em `text-muted-foreground`, sem frase, sem seta, sem ação.
- Passo pendente: círculo tracejado à esquerda, `ChevronRightIcon` (`@heroicons/react/16/solid`) à direita; realce `bg-foreground/9` no cursor e `active:` no toque.
- A caixa dos passos: fio + `rounded-row-lg`, linhas separadas por fio. Só tokens; nada em `src/components/ui/`.
- "Cadastrar o limite" é um link para `creditCardDetailPath(card.id) + "?editar=1"`.
- `semCompras` = nenhuma linha de `ccRows` do cartão e nenhuma compra parcelada ativa no cartão (`plansDoCartao(...).length === 0`).
- O convidado (`somenteLeitura`) nunca vê os passos. Com compras, a ficha de sempre (`LimitBar`), com ou sem limite.
- No cartão sem compras o `nomeDoLink` diz "Nenhuma compra ainda." no lugar do estado.
- Arquivos do dono que não se tocam nem se commitam: `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `src/components/subscriptions/subscription-charges-chart(.test).ts(x)`, `src/components/ui/chart.tsx`, `src/components/ui/chart-versions.test.ts`, `src/components/ui/top-bar.tsx`, `docs/design/assinaturas/*`, `docs/design/painel/*`.
- `git add` só por caminho explícito; sem push; commit termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Abrir o lançamento pelo passo e fechar sem mexer não pode perguntar "Descartar alterações?" (o cartão entra na fotografia).
2. Fechar e abrir o lançamento pelo "+ Adicionar" depois não pode herdar o cartão do passo (o provider solta o `cartaoId` ao fechar, como a frase).
3. Clicar num passo não pode também navegar ao detalhe pelo link esticado (o passo fica em `z-10` e o clique não borbulha para o link).
4. O cartão inativo sem compras: segue a mesma regra (mostra os passos, esmaecido pelo `inactive`).
5. Cartão sem `onTransactionCreate` disponível (fora do provider): o passo 1 não quebra; usa `useGlobalShellDialogsOptional()` e, sem ele, não renderiza o botão.

---

### Task 1: Lançar com o cartão já escolhido

**Files:**
- Modify: `src/components/layout/global-shell-dialogs-provider.tsx` (tipo `openTransactionCreate`, estado `createCartao`, limpeza no fechar, prop no `TransactionFormDialog`)
- Modify: `src/components/transactions/transaction-form-dialog.tsx` (prop `cartaoInicial?: string`, repassada ao `useTransactionForm`; `usarPaleta` exige `!cartaoInicial`)
- Modify: `src/components/transactions/transaction-form-use.tsx` (opção `cartaoInicial?: string`; no ramo de criação dos valores iniciais, `paymentMethod: "credit_card"` e `paymentCreditCardId: cartaoInicial`, antes do `setSnapshot`; entra nas dependências do efeito)
- Test: `src/components/transactions/transaction-form-cartao-inicial.test.ts` (novo)

**Interfaces:**
- Produces: `openTransactionCreate(mode: NewTransactionMode, opts?: { frase?: string; fotoInicial?: File; cartaoId?: string }): void`.

- [ ] **Step 1: Write the failing tests** (regex no fonte, com `lerFonte` e `semComentarios` de `@/test/fonte`)

```ts
it("o provider aceita cartaoId, passa ao diálogo e solta ao fechar", () => {
  const src = semComentarios(lerFonte("src/components/layout/global-shell-dialogs-provider.tsx"))
  expect(src).toMatch(/cartaoId\?: string/)
  expect(src).toContain("cartaoInicial={createCartao}")
  expect(src).toMatch(/setCreateCartao\(undefined\)/)
})

it("o formulário nasce no crédito com o cartão dado, dentro da fotografia", () => {
  const src = semComentarios(lerFonte("src/components/transactions/transaction-form-use.tsx"))
  expect(src).toMatch(/cartaoInicial\s*\?\s*"credit_card"/)
  expect(src).toMatch(/\[active, editingTransaction, kindInicial, initialInstallmentEditScope, cartaoInicial\]/)
})

it("com o cartão escolhido, a paleta não abre", () => {
  const src = semComentarios(lerFonte("src/components/transactions/transaction-form-dialog.tsx"))
  expect(src).toMatch(/usarPaleta =[\s\S]*!cartaoInicial/)
})
```

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/components/transactions/transaction-form-cartao-inicial.test.ts`

- [ ] **Step 3: Implement** conforme os Files acima. O valor inicial só vale na criação (`!editingTransaction`) e com `kindInicial` de despesa; receita e parcelada ignoram.

- [ ] **Step 4: Run, expect PASS** — `npx vitest run src/components/transactions src/components/layout && npx tsc --noEmit && npx eslint src/components/layout/global-shell-dialogs-provider.tsx src/components/transactions/transaction-form-dialog.tsx src/components/transactions/transaction-form-use.tsx`

- [ ] **Step 5: Commit** — `git add` os três arquivos e o teste; mensagem `feat(lancamento): abrir o lançamento com um cartão já escolhido`.

---

### Task 2: Os primeiros passos na grade

**Files:**
- Modify: `src/lib/credit-cards/lista.ts` (`CartaoDaLista.semCompras: boolean`, nos dois ramos, convidado incluído)
- Modify: `src/lib/credit-cards/lista.test.ts`
- Modify: `src/components/credit-cards/cartao-da-grade.tsx` (componente local `PrimeirosPassos({ item })`; `Card` + `CardLink`; `nomeDoLink`)
- Modify: `src/components/credit-cards/cartao-da-grade.test.ts`
- Docs: `docs/superpowers/specs/2026-12-04-cartao-vazio-primeiros-passos-design.md`, este plano e `docs/design/cartoes/cartao-vazio-opcoes.html` entram no commit.

**Interfaces:**
- Consumes: `useGlobalShellDialogsOptional()?.openTransactionCreate("expense", { cartaoId: card.id })` (Task 1). Confira o nome exato do modo de despesa em `NewTransactionMode`.
- Produces: `CartaoDaLista.semCompras`.

- [ ] **Step 1: Write the failing tests**

Em `lista.test.ts`, com os construtores que o arquivo já usa:
- `semCompras` é `true` para um cartão sem `ccRows` nem plano ativo;
- é `false` com uma linha de `ccRows` do cartão;
- é `false` só com um plano parcelado ativo no cartão.

Em `cartao-da-grade.test.ts` (render estático, como o arquivo já faz):
- com `semCompras: true` e `limite: null`: contém "Lançar a primeira compra", "Para a fatura começar a contar", "Cadastrar o limite", "Para ver quanto ainda dá para gastar", e um `href` terminando em `?editar=1`; não contém `data-slot="limit-bar"`;
- com `semCompras: true` e `limite` presente: "Cadastrar o limite" sem a frase e sem `?editar=1`, com `line-through`;
- com `semCompras: false`: tem `data-slot="limit-bar"` e não tem "Lançar a primeira compra";
- `somenteLeitura` com `semCompras: true`: não tem "Lançar a primeira compra".
- no fonte: `CardLink` presente.

- [ ] **Step 2: Run, expect FAIL** — `npx vitest run src/lib/credit-cards/lista.test.ts src/components/credit-cards/cartao-da-grade.test.ts`

- [ ] **Step 3: Implement.** O botão do passo 1 é `<button type="button">` com `onClick` que chama `preventDefault`/`stopPropagation` antes de abrir o lançamento; o passo 2 é `<Link>`. Os dois ficam acima do `CardLink` (`relative z-10`). Leia o `CardLink` em `src/components/ui/card.tsx` e um uso dele antes, e mantenha o realce de cursor do cartão de hoje.

- [ ] **Step 4: Run, expect PASS** — `npx vitest run src/lib/credit-cards src/components/credit-cards && npx tsc --noEmit && npx eslint src/components/credit-cards/cartao-da-grade.tsx src/lib/credit-cards/lista.ts && npm run ds:audit -- src/components/credit-cards/cartao-da-grade.tsx`

- [ ] **Step 5: Commit** — `git add` os arquivos desta task e os três docs; mensagem `feat(cartoes): o cartão sem compras mostra os primeiros passos`.
