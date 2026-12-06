# "+ Novo cartão" na cápsula do topo: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** no telefone, em `/credit-cards`, o "+" (Novo cartão) mora na cápsula do topo junto da lupa, e a linha "+ Novo cartão" do corpo sai.

**Architecture:** reaproveita o caminho do "⋯": a página publica a ação com `usePageChromeMenu` e o `AppHeader` a põe na ponta parada da `TopBarActionGroup`. Para a cápsula não crescer no carregamento, a rota declara o "+" inerte por uma função nova em `mobile-navigation.ts`.

**Tech Stack:** Next 16, React 19, Tailwind v4, Vitest (testes de fonte com `lerFonte`/`semComentarios` e `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-12-06-novo-cartao-na-capsula-design.md`

## Global Constraints

- Desktop não muda: o "Novo cartão" do `PageHeader` fica.
- `mobileHeaderMenuFor` não muda (segue decidindo o "⋯" e o seletor de carteira).
- Rótulo exato: "Novo cartão"; ícone `PlusIcon` (`@heroicons/react/16/solid`); vidro `TopBarAction plate tooltip={false}`.
- Convidado (`!podeEscrever`) publica `null`: só a lupa. Sem `canCreateCard`, o "+" aparece `disabled`.
- Não tocar: `src/components/ui/top-bar.tsx`, `src/components/ui/chart.tsx`, `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`, `docs/design/*`, `src/components/subscriptions/*`, `src/components/ui/button.tsx`, `src/app/designsystem/*`.
- Git: `git add` só por caminho; sem stash; sem push; commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Sem E2E.

## Review Focus

1. Antes de a tela publicar, `/credit-cards` já mostra o "+" inerte (cápsula não cresce). Teste na Task 1.
2. Outras rotas (detalhe do cartão `/credit-cards/<id>`, Painel) não ganham o "+". Teste na Task 1.
3. Convidado: a tela publica `null` e a cápsula fica só com a lupa. Teste na Task 2.
4. O nó publicado é memorizado (senão republica a cada render). Teste de fonte na Task 2.
5. A linha `Toolbar` com "Novo cartão" sumiu do telefone; o desktop segue com o botão do cabeçalho. Teste na Task 2.

---

### Task 1: o "+" inerte da rota

**Files:**
- Modify: `src/config/mobile-navigation.ts` (junto de `mobileHeaderMenuFor`, ~linha 385)
- Modify: `src/components/layout/app-header.tsx` (o `const menu =`, ~linha 224)
- Test: `src/config/mobile-navigation.test.ts`, `src/components/layout/page-chrome-menu.test.ts`

**Interfaces:**
- Produces: `mobileHeaderNovoFor(pathname: string): string | null` em `mobile-navigation.ts` — `"Novo cartão"` só para `pathname === ROUTES.CREDIT_CARDS`, senão `null`.

- [ ] **Step 1: testes.**
  - `mobile-navigation.test.ts`, `describe("o + do cabeçalho pela rota")`: `mobileHeaderNovoFor("/credit-cards")` → `"Novo cartão"`; `"/credit-cards/abc"`, `"/dashboard"`, `"/categories"` → `null`.
  - `page-chrome-menu.test.ts`: novo `it("antes de a tela falar, a rota do + declara o + inerte")` — o fonte do cabeçalho contém `mobileHeaderNovoFor(pathname)` e um `<TopBarAction type="button" label={` … `} plate tooltip={false} aria-disabled>` com `<PlusIcon`. O teste antigo do "⋯" continua passando (ajuste o regex dele só se a ordem dos ternários mudar, mantendo o que ele prova).
- [ ] **Step 2:** `npx vitest run src/config/mobile-navigation.test.ts src/components/layout/page-chrome-menu.test.ts` → FALHA.
- [ ] **Step 3:** implementar a função; no `AppHeader`, `menu` = publicado → senão "⋯" inerte (`mobileHeaderMenuFor`) → senão "+" inerte com `label={novo}` (`mobileHeaderNovoFor`) → senão `null`. `PlusIcon` de `@heroicons/react/16/solid`, `className="size-4"`, `aria-hidden`.
- [ ] **Step 4:** a linha do Step 2 → PASSA; `npx tsc --noEmit` limpo; `npx vitest run src/components/layout/ src/config/` passa.
- [ ] **Step 5:** commit `feat(topo): a rota de Cartões declara o + inerte na cápsula` (só os 4 arquivos).

### Task 2: a tela publica o "+" e a linha sai

**Files:**
- Modify: `src/app/(app)/credit-cards/page-client.tsx` (bloco `isMobile ? (` ~linha 234 com a `Toolbar`)
- Modify: `src/components/credit-cards/lista-v3.test.ts`
- Modify: `docs/JORNADAS.md` (linha ~1110: "com \"Novo cartão\" na barra da lista"), `docs/atlas/template.html` (o mesmo trecho), `docs/atlas/atlas-jornadas.html` (regenerado)

**Interfaces:**
- Consumes: `usePageChromeMenu(menu: React.ReactNode | null, enabled?: boolean)` de `@/components/layout/page-chrome-provider`; Task 1 garante o "+" inerte antes da publicação.

- [ ] **Step 1: testes** em `lista-v3.test.ts` (fonte do `page-client.tsx` sem comentários):
  - `"o + mora na cápsula do topo"`: contém `usePageChromeMenu(` com `isMobile` no `enabled`; contém `label="Novo cartão"` dentro de um `useMemo`; publica `null` quando `!podeEscrever`.
  - `"a linha do + saiu do corpo"`: não contém `<Toolbar>` nem o import de `@/components/ui/toolbar`; o `PageHeader` do desktop segue com "Novo cartão".
  - Remova ou troque as asserções antigas que esperavam a `Toolbar` com "Novo cartão".
- [ ] **Step 2:** `npx vitest run src/components/credit-cards/lista-v3.test.ts` → FALHA.
- [ ] **Step 3:** em `page-client.tsx`: `const novoNoTopo = useMemo(() => podeEscrever ? <TopBarAction type="button" label="Novo cartão" plate tooltip={false} disabled={!canCreateCard} onClick={() => setCreateOpen(true)}><PlusIcon className="size-4" aria-hidden /></TopBarAction> : null, [podeEscrever, canCreateCard])` e `usePageChromeMenu(novoNoTopo, isMobile)`. Os hooks ficam antes de qualquer `return` antecipado do componente. Apague o bloco `Toolbar` do telefone e o import de `Toolbar` se ficar sem uso; o comentário acima do bloco passa a dizer que o "+" mora na cápsula do topo.
- [ ] **Step 4:** `npx vitest run src/components/credit-cards/ "src/app/(app)/credit-cards/"` passa; `npx tsc --noEmit` limpo; `npx eslint "src/app/(app)/credit-cards/page-client.tsx"` sem erro.
- [ ] **Step 5:** docs: "com \"Novo cartão\" na barra da lista" → "com o \"+\" (Novo cartão) na cápsula do topo, junto da lupa (6/dez/2026)" em JORNADAS e no template; `python3 docs/atlas/build.py`.
- [ ] **Step 6:** commit `feat(cartoes): o + de Novo cartão mora na cápsula do topo` (page-client, lista-v3.test, JORNADAS, template, atlas-jornadas).
