# O cartão no seletor com ícone e cor própria · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a plaquinha branca da bandeira (`CreditCardBrandChip`) pelo ícone de cartão num `ColorTile`, com uma cor da paleta por cartão (pela ordem de cadastro), no seletor de cartão dos dois formulários e no "Como foi pago".

**Architecture:** Uma função pura `corDoCartao` decide a cor; uma peça `CartaoLadrilho` (fora de `ui/`, em `src/components/credit-cards/`) pinta o `ColorTile` com o ícone; os cinco lugares que usavam `CreditCardBrandChip` passam a usá-la, e a linha da lista ganha a bandeira por escrito.

**Tech Stack:** Next/React/TS, Tailwind v4, Vitest (`environment: "node"`, `renderToStaticMarkup`, `lerFonte`/`semComentarios` de `@/test/fonte`).

**Spec:** `docs/superpowers/specs/2026-11-28-cartao-com-icone-design.md` · mockup `docs/design/assinaturas/cartao-opcoes.html` (I1).

## Global Constraints

- `AGENTS.md` é a regra: cor da pessoa é `ColorTile` (`tint="vivid"`, o padrão), nada de `style={{ backgroundColor }}`; ícone Heroicons pelo tamanho (dentro do `ColorTile` o degrau manda no corpo); tokens.
- Cor: `TILE_PALETTE` (`src/lib/tile-palette.ts`), índice = posição do cartão na lista de **todos** os cartões da carteira (ativos e inativos) ordenada por `created_at` crescente (empate pelo `id`), módulo 8.
- Tamanhos: `ColorTile size="md"` (32) nas linhas da lista (`CreditCardRows`); `size="xs"` (24) nos gatilhos de campo; no centro do "Como foi pago", `size="md"`.
- Texto da linha: nome em cima; embaixo `"<bandeira> · •••• <last_four>"` quando há bandeira (`brand` aparado, não vazio), senão `"•••• <last_four>"`, seguido do que a linha já mostra hoje.
- Fora: banco, tela Cartões, Painel, `RegisteredCreditCardFace`, cadastro do cartão. O `CreditCardBrandChip` continua existindo (outros podem usar); só sai destes cinco lugares.
- Dev usa o banco de produção: não gravar dados. Verificação: `npx tsc --noEmit && npx eslint src/components/credit-cards src/components/transactions/transaction-form-fields.tsx src/components/subscriptions src/components/analise-do-mes src/lib && npx vitest run src/lib/cor-do-cartao.test.ts src/components/credit-cards src/components/subscriptions src/components/transactions src/components/analise-do-mes` e `npm run ds:audit -- src/components/credit-cards src/components/subscriptions src/components/analise-do-mes`.
- Commit com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; staging só dos arquivos da tarefa (há mudanças de outra sessão em `CLAUDE.md`, `src/components/ui/top-bar.tsx`, `graphify-out/graph.json`, `docs/design/painel/`, e mudanças desta sessão ainda sem commit em `src/components/subscriptions/*`, `src/lib/subscriptions/*`, `src/lib/*`, `supabase/*`, `docs/*` — **não as inclua nem as reverta**; se um arquivo da tarefa já tiver mudança pendente, faça commit só dos hunks da tarefa com `git add -p`). Sem push.

## Review Focus

1. **Cartão que não está na lista** (id ausente): cor da primeira parada, sem quebrar. Teste na Task 1.
2. **Nove cartões ou mais:** a paleta recomeça (o 9º pega a 1ª cor). Teste na Task 1.
3. **Cartão inativo entre ativos:** conta na ordem, e a cor dos outros não muda quando ele é desativado. Teste na Task 1.
4. **Sem bandeira:** a linha mostra só "•••• 1234", sem " · " solto. Teste na Task 2.
5. **Mesmo `created_at`:** o desempate pelo `id` deixa a ordem estável. Teste na Task 1.

---

### Task 1: A cor e o ladrilho do cartão

**Files:**
- Create: `src/lib/cor-do-cartao.ts`, `src/lib/cor-do-cartao.test.ts`
- Create: `src/components/credit-cards/cartao-ladrilho.tsx`, `src/components/credit-cards/cartao-ladrilho.test.ts`

**Interfaces:**
- Produces: `corDoCartao(cartaoId: string, cartoes: Pick<CreditCard, "id" | "created_at">[]): string` (um `hex` de `TILE_PALETTE`).
- Produces: `CartaoLadrilho({ cartaoId, cartoes, size = "md", className }: { cartaoId: string; cartoes: Pick<CreditCard, "id" | "created_at">[]; size?: "xs" | "md"; className?: string })` — `ColorTile` com `color={corDoCartao(...)}`, `aria-hidden`, e o `CreditCardIcon` (`@heroicons/react/16/solid` para `xs`, `20/solid` para `md`, seguindo a régua do tamanho do AGENTS).

- [ ] **Step 1: Testes que falham** — em `cor-do-cartao.test.ts`, com `c = (id, created_at)`:
  - três cartões fora de ordem → cada um recebe `TILE_PALETTE[i].hex` pela ordem de `created_at`;
  - id ausente → `TILE_PALETTE[0].hex`;
  - nove cartões → o 9º tem a mesma cor do 1º;
  - empate de `created_at` → o menor `id` vem antes;
  - a lista inclui o inativo (a função não filtra nada: passe um objeto com `is_active: false` e confira que ele ocupa a sua posição).
  - Em `cartao-ladrilho.test.ts`: o HTML contém `data-slot="color-tile"` e um `<svg`, e a fonte não contém `backgroundColor`.
- [ ] **Step 2:** `npx vitest run src/lib/cor-do-cartao.test.ts src/components/credit-cards/cartao-ladrilho.test.ts` → FAIL.
- [ ] **Step 3:** Implementar as duas.
- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5: Commit** — `feat(cartões): cor por cartão e o ladrilho com o ícone`

---

### Task 2: Os cinco lugares usam o ladrilho

Abrir `docs/design/assinaturas/cartao-opcoes.html`, seção "Com ícone", I1, antes de começar (o pedido do dono: a I1 com cor diferente por cartão).

**Files:**
- Modify: `src/components/transactions/transaction-form-fields.tsx` (`CreditCardRows` ~l.194; gatilho do estorno ~l.816; gatilho do cartão ~l.905)
- Modify: `src/components/subscriptions/subscription-form-fields.tsx` (gatilho ~l.269)
- Modify: `src/components/analise-do-mes/como-foi-pago.tsx` (~l.100; se a lista `cartoes` de lá não tiver `created_at`, trazer da fonte de onde ela vem)
- Test: `src/components/transactions/credit-card-rows.test.ts` (novo) e ajustes em testes existentes que esperem a plaquinha

**Interfaces:**
- Consumes: `CartaoLadrilho` (Task 1). Em `CreditCardRows` e nos gatilhos, passar a lista **completa** de cartões recebida (não a filtrada por ativos) como `cartoes`.

- [ ] **Step 1: Testes que falham**
  - `CreditCardRows` renderizado com dois cartões ativos (`brand: "Visa"` e `brand: null`): contém dois `data-slot="color-tile"` com cores diferentes; contém "Visa · •••• 3063"; para o sem bandeira contém "•••• 4410" e não contém " · •••• 4410" precedido de vazio (assertar que não há `"> · "`);
  - fonte dos três arquivos não contém `CreditCardBrandChip`.
- [ ] **Step 2:** `npx vitest run src/components/transactions/credit-card-rows.test.ts` → FAIL.
- [ ] **Step 3:** Trocar os cinco usos; a segunda linha da `CreditCardRows` ganha a bandeira por escrito (Global Constraints).
- [ ] **Step 4:** Verificação dos Global Constraints → PASS, `ds:audit` sem achados.
- [ ] **Step 5: Commit** — `feat(cartões): o seletor mostra o ícone com a cor do cartão`

---

### Task 3: Conferência no navegador (controlador)

- [ ] `http://localhost:3000/subscriptions?new=1`, escolher "Crédito" (sem salvar): gatilho e lista do cartão, desktop e 375px, claro e escuro. Mesmo no formulário de lançamento.
- [ ] `graphify update .`
