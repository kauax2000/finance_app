# O cartão da assinatura no padrão de Categorias · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O cartão da assinatura reage ao cursor como o de categoria (realce, seta ao lado do nome) e ganha o ⋯ com Editar, Pausar/Reativar e Excluir.

**Architecture:** `SubscriptionCard` deixa de ser um botão inteiro: vira `Card` com `CardHeader`/`CardAction`/`CardContent`, e o detalhe abre por um `CardLink` sobre um botão no nome. As ações saem de uma lista única usada pelo ⋯ (`DropdownMenu`) e pelo clique direito (`ContextMenu`, desligado no telefone).

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`renderToStaticMarkup`, `lerFonte`/`semComentarios`).

**Spec:** `docs/superpowers/specs/2026-11-29-cartao-assinatura-hover-design.md` · referência: `src/components/categories/expense-category-card.tsx` (~l.125-200).

## Global Constraints

- Copiar do cartão de categoria, sem inventar: o `Card` com `className="group h-full hover:border-foreground/20 hover:bg-muted/40 md:active:border-foreground/20 md:active:bg-muted/40"` (mantendo `inactive` na pausada); a seta `ChevronRightIcon` depois do nome com as mesmas classes de opacidade/deslize e `max-md:hidden`; o ⋯ `Button type="button" variant="tertiary" size="icon-md"` com `EllipsisVerticalIcon`, as mesmas classes (`opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100`, cor `text-muted-foreground hover:text-foreground active:text-foreground`), `onPointerDown` que para a propagação e `aria-label={`Opções da assinatura ${nome}`}`, dentro de `CardAction`.
- Abrir o detalhe: `CardLink asChild` sobre um `<button type="button">` com o nome que chama `onOpen(s)`; o nome acessível desse botão é o de hoje (`nomeDaAssinatura`). O ⋯ não abre o detalhe.
- Ações numa lista só (Editar, Pausar ou Reativar, Excluir, com os ícones e o `variant="destructive"` de hoje), usada pelo `DropdownMenu` do ⋯ e pelo `ContextMenu` da agenda; o `ContextMenuTrigger` fica `disabled` no telefone (`useIsMobile`), como em `category-card-context-menu.tsx`.
- Ladrilho, valor, sufixo e pé (data, distância, "Pausada") seguem iguais.
- `AGENTS.md`: tokens, Heroicons pelo tamanho, `type="button"` em todo botão. Dev usa o banco de produção: não gravar dados.
- Verificação: `npx tsc --noEmit 2>&1 | grep -v "^\.next/"` (vazio), `npx eslint src/components/subscriptions`, `npx vitest run src/components/subscriptions`, `npm run ds:audit -- src/components/subscriptions`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (nunca `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`, `docs/design/painel/`). Sem push.

## Review Focus

1. **Botão dentro de botão:** nenhum `<button>` aninhado no cartão. Teste na Task 1.
2. **Tocar no ⋯ não abre o detalhe** (para a propagação, como Categorias). Teste de fonte na Task 1.
3. **Pausada:** o ⋯ mostra "Reativar"; o cartão segue esmaecido. Teste na Task 1.
4. **Telefone:** o ⋯ fica à vista (`pointer-coarse:opacity-100`) e o menu de contexto desligado. Teste de fonte na Task 1.

---

### Task 1: O cartão com realce, seta e ⋯

**Files:**
- Modify: `src/components/subscriptions/subscription-card.tsx`, `src/components/subscriptions/subscription-agenda.tsx` (passar as ações ao cartão e reaproveitar a lista no `ContextMenu`)
- Test: `src/components/subscriptions/subscription-card.test.ts`, `src/components/subscriptions/subscription-agenda.test.ts`

**Interfaces:**
- `SubscriptionCard` ganha `onEdit`, `onToggleActive` e `onDelete` (mesmas assinaturas que a `SubscriptionAgenda` já recebe); a raiz deixa de ser o `<button>`.

- [ ] **Step 1: Testes que falham:**
  - o HTML do cartão não tem `<button` dentro de `<button` (nenhum botão aninhado) e tem `data-slot="card-link"`;
  - existe um botão com `aria-label="Opções da assinatura Jiu Jitsu"` e as classes `opacity-0`, `group-hover:opacity-100` e `pointer-coarse:opacity-100`;
  - o cartão raiz tem `hover:bg-muted/40`, e há um `svg` de seta depois do nome com `group-hover:opacity-100`;
  - o botão do nome tem o mesmo `aria-label` que a `SubscriptionRow` gera;
  - fonte: o ⋯ tem `onPointerDown` com `stopPropagation`, e o `ContextMenuTrigger` da agenda tem `disabled={` ligado a `useIsMobile`;
  - a lista de ações para uma pausada contém "Reativar" e, para ativa, "Pausar".
- [ ] **Step 2:** `npx vitest run src/components/subscriptions/subscription-card.test.ts src/components/subscriptions/subscription-agenda.test.ts` → FAIL.
- [ ] **Step 3:** Implementar conforme os Global Constraints.
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(assinaturas): o cartão mostra as opções no ⋯, como em Categorias`

---

### Task 2: Conferência (controlador)

- [ ] `http://localhost:3000/subscriptions`, desktop: realce e seta no cursor, ⋯ aparece e abre o menu sem abrir o detalhe; tocar no cartão abre o detalhe. 375px: ⋯ à vista. Sem salvar nada.
- [ ] `graphify update .`
