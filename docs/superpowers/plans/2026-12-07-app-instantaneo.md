# App que parece instantâneo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o app responde na hora a cada toque: escritas otimistas, pré-carga no telefone, listas longas virtualizadas e imagens leves com esqueleto.

**Architecture:** nada muda de tela nem de jornada; muda quando o dado aparece. As escritas gravam primeiro no cache do TanStack Query por um ajudante único (`escreverOtimista`) e confirmam com o servidor depois, voltando atrás no erro. A barra de baixo reaproveita o `prefetchNavRouteHref` da barra lateral. Transações liga o `virtualize` que o `DataTable` já tem. As imagens passam pelo `next/image`.

**Tech Stack:** Next 16, React 19, TanStack Query (cache persistido no IndexedDB, `src/lib/queries/idb-persister.ts`), TanStack Table + `@tanstack/react-virtual`, Supabase, Vitest.

**Spec:** o reel "10/10 aspects of a disgustingly fast app" (@lnunesdesigns), resumido abaixo em "Ponto de partida", e o inventário `docs/superpowers/specs/2026-12-07-escritas-otimistas.md` (produzido na Task 1, é a spec da Task 3).

## Ponto de partida (medido em 07/12/2026)

| # | Dica do vídeo | Hoje | Neste plano |
|---|---|---|---|
| 1 | Esqueleto em vez de roda | Feito (`loading.tsx` + `AdiarMontagem`) | — |
| 2 | Atualização otimista | Só `categories/page-client.tsx` e `members/page-client.tsx` | Tasks 1–3 |
| 3 | Cache primeiro | Feito (`persist.ts`, `idb-persister.ts`) | — |
| 4 | Borrão nas imagens | Não tem | Task 5 |
| 5 | Busca com espera e cancelamento | Feito (`use-transactions-search.ts`, `use-command-search.ts`) | — |
| 6 | Virtualizar listas longas | `DataTable virtualize` existe; nenhuma tela liga | Task 6 |
| 7 | Imagem moderna no tamanho certo | 6 `<img>` crus fora do catálogo | Task 5 |
| 8 | Pré-carregar a próxima tela | Só a barra lateral do desktop | Task 4 |
| 9 | Fonte pré-carregada | Feito (`next/font`) | — |
| 10 | `pointerdown` em vez de `click` | **Fora do plano, por decisão do dono** | — |

## File Structure

| Arquivo | Responsabilidade |
|---|---|
| `docs/superpowers/specs/2026-12-07-escritas-otimistas.md` (novo) | Inventário: cada escrita, a chave que ela toca, otimista ou espera |
| `src/lib/queries/otimista.ts` (novo) | O único ajudante de escrita otimista |
| Arquivos de escrita listados no inventário | Passam a chamar `escreverOtimista` |
| `src/components/layout/mobile-bottom-nav.tsx` e a página `/me` | Pré-carga no toque |
| `next.config.ts` + os 6 arquivos com `<img>` | Imagens |
| `src/components/transactions/transacoes-tabela.tsx` | Liga a virtualização |

## Global Constraints

- Nenhuma rota, destino, texto ou diálogo muda: não é mudança de jornada; `JORNADAS.md` e o Atlas ficam como estão.
- Toda escrita otimista passa por `escreverOtimista`; nenhuma tela escreve `onMutate`/`setQueryData` à mão.
- No erro: o cache volta ao de antes e aparece **um** toast de erro de `@/lib/toast`. Nenhum toast "Salvo" novo.
- A fila offline continua igual: sem rede, a escrita vai para a fila como hoje, e o otimista só antecipa o que a tela mostra.
- Pré-carga só busca dado: a navegação continua no clique.
- Limiar de virtualização: **200** linhas (`LIMIAR_DE_VIRTUALIZACAO`).
- `src/components/ui/` só com o registro completo (invariante 8); se uma task pedir peça nova, pare e pergunte.
- Git: `git add` por caminho; sem `stash`, sem force. Commits em português, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Antes de cada commit: `npx tsc --noEmit && npm run lint && npm run test:unit` limpos.

## Review Focus

1. Servidor recusa uma escrita otimista: a lista volta exatamente ao que era, sem item fantasma, e o erro aparece uma vez. Teste na Task 2 (`volta no erro`) e um por área na Task 3.
2. Duas escritas seguidas na mesma lista (editar e logo excluir): um refetch da primeira não pode trazer de volta o item excluído. Teste na Task 2 (`segunda escrita vê a primeira`).
3. Escrita sem rede: o item fica na tela e entra na fila offline, sem toast de erro. Teste na Task 3, Transações.
4. Pré-carga em economia de dados ou na aba já ativa: nada é buscado. Teste na Task 4.
5. Lista virtualizada no telefone (grupos `inset` e deslize da linha): os grupos e o deslize continuam funcionando com 300 linhas. Teste na Task 6.

---

### Task 1: inventário das escritas

**Files:**
- Create: `docs/superpowers/specs/2026-12-07-escritas-otimistas.md`

**Interfaces:**
- Produces: a tabela que a Task 3 segue. Colunas: área, arquivo:linha, ação, chaves de query tocadas, `otimista` | `espera`, motivo.

- [ ] **Step 1:** procurar `.insert(`, `.update(`, `.upsert(`, `.delete(`, `.rpc(` e `functions.invoke(` em `src/` (fora de `test` e `designsystem`) e preencher uma linha por ação.
- [ ] **Step 2:** classificar: `otimista` quando a pessoa espera ver na hora (lançar, editar, excluir, mudar categoria, marcar/desmarcar pago, pausar/retomar/excluir assinatura, ler notificação); `espera` quando o resultado vem do servidor (importar extrato, convite, excluir conta, pagamento de plano, lançamento inteligente).
- [ ] **Step 3:** commit `docs: inventário das escritas otimistas`.

### Task 2: `escreverOtimista`

**Files:**
- Create: `src/lib/queries/otimista.ts`
- Test: `src/lib/queries/otimista.test.ts`
- Modify: `src/app/(app)/categories/page-client.tsx`, `src/app/(app)/members/page-client.tsx`

**Interfaces:**
- Produces:
  ```ts
  export async function escreverOtimista<T>(opcoes: {
    queryClient: QueryClient
    chaves: QueryKey[]
    aplicar: (anterior: T | undefined) => T | undefined
    escrever: () => Promise<unknown>
    mensagemDeErro: string
  }): Promise<void>
  ```
  Cancela as `chaves`, guarda os dados, aplica, escreve; no erro devolve os dados e chama o toast de erro com `mensagemDeErro`; no fim invalida as `chaves`. Relança o erro para quem quiser reagir.

- [ ] **Step 1: testes** com um `QueryClient` real e o toast simulado:
  - `mostra antes de o servidor responder`: com `escrever` pendente, `getQueryData(chave)` já é `aplicar(anterior)`.
  - `volta no erro`: `escrever` rejeita → `getQueryData(chave)` igual (`toEqual`) ao anterior e toast chamado 1 vez com `mensagemDeErro`.
  - `invalida no fim`: `invalidateQueries` chamado com cada chave, no sucesso e no erro.
  - `segunda escrita vê a primeira`: duas chamadas seguidas; a segunda recebe em `aplicar` o resultado da primeira.
- [ ] **Step 2:** `npx vitest run src/lib/queries/otimista.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3:** implementar `escreverOtimista` em `src/lib/queries/otimista.ts`, extraindo o que `categories/page-client.tsx` já faz.
- [ ] **Step 4:** o mesmo comando → PASS.
- [ ] **Step 5:** trocar o otimista à mão de Categorias e Membros pelo ajudante; os testes que já existem passam sem edição.
- [ ] **Step 6:** commit `feat: ajudante de escrita otimista`.

### Task 3: escritas otimistas por área (um commit por área)

**Files:** os da coluna `otimista` do inventário, área a área; testes no `*.test.ts` vizinho de cada arquivo.

**Interfaces:**
- Consumes: `escreverOtimista` (Task 2).

Para cada área, o mesmo ciclo:

- [ ] **Step 1: testes da área**, um par por ação, com o Supabase simulado:
  - `<ação> aparece antes da resposta`: depois de disparar e antes de resolver, o cache da lista já tem o resultado.
  - `<ação> volta no erro`: com o Supabase rejeitando, o cache volta ao de antes.
- [ ] **Step 2:** rodar os testes da área → FAIL.
- [ ] **Step 3:** trocar a escrita por `escreverOtimista` com as chaves do inventário.
- [ ] **Step 4:** rodar → PASS. Checagens globais. Commit `feat: <área> otimista`.

Áreas, nesta ordem:
- [ ] **Transações:** lançar, editar, excluir (uma e em lote), mudar categoria. Mais o teste `sem rede vai para a fila sem erro` (Review Focus 3).
- [ ] **Contas a pagar e cartões:** marcar e desmarcar como pago, "Já paguei".
- [ ] **Assinaturas:** pausar, retomar, excluir.
- [ ] **Notificações:** marcar como lida, marcar todas.

### Task 4: pré-carga na barra de baixo e na página Você

**Files:**
- Modify: `src/components/layout/mobile-bottom-nav.tsx`, a página `/me` em `src/app/(app)/`
- Test: `src/components/layout/mobile-bottom-nav.test.ts`

**Interfaces:**
- Consumes: `prefetchNavRouteHref(queryClient, workspaceId, href, user?)` de `src/components/layout/sidebar-route-prefetch.ts`.

- [ ] **Step 1: testes:**
  - `pré-carrega no pointerdown`: `pointerdown` numa aba inativa chama `prefetchNavRouteHref` 1 vez com o `href` dela.
  - `pré-carrega no foco`: idem no `focus`.
  - `não pré-carrega a aba ativa`: 0 chamadas.
  - `respeita a economia de dados`: com `navigator.connection.saveData = true`, 0 chamadas.
- [ ] **Step 2:** `npx vitest run src/components/layout/mobile-bottom-nav.test.ts` → FAIL.
- [ ] **Step 3:** ligar a pré-carga no `pointerdown` e no `focus` das abas, e nas linhas Cartões, Contas a pagar e Assinaturas da `/me`, como faz a `app-sidebar.tsx`.
- [ ] **Step 4:** o mesmo comando → PASS. Commit `feat: pré-carga no toque do telefone`.

### Task 5: imagens leves com esqueleto

**Files:**
- Modify: `next.config.ts` (`images.remotePatterns` com o host do Supabase Storage, lido da URL que o projeto já usa)
- Modify: `src/components/dashboard/dashboard-recent-transactions.tsx`, `src/components/account/edit-profile-dialog.tsx`, `src/components/transactions/visualizador-de-anexo.tsx`, `src/components/transactions/lancamento-inteligente.tsx`, `src/components/ui/card.tsx`, `src/components/ui/onboarding.tsx`

- [ ] **Step 1:** decidir por arquivo: `next/image` com `sizes`; ou fica `<img>` (prévia `blob:`, URL assinada de anexo privado), com o motivo num comentário.
- [ ] **Step 2:** enquanto carrega, o `Skeleton` por baixo e a imagem entra esmaecendo; sem cor crua.
- [ ] **Step 3:** `npm run ds:audit -- <arquivos tocados>` sem achados novos; checagens globais.
- [ ] **Step 4:** commit `perf: imagens pelo next/image com esqueleto`.

### Task 6: virtualizar Transações

**Files:**
- Modify: `src/components/transactions/transacoes-tabela.tsx`
- Test: `src/components/transactions/transacoes-tabela.test.ts`

**Interfaces:**
- Consumes: `DataTable` prop `virtualize?: { estimateSize?: number; overscan?: number }`.
- Produces: `export const LIMIAR_DE_VIRTUALIZACAO = 200` em `transacoes-tabela.tsx`.

- [ ] **Step 1: testes:**
  - `não virtualiza até 200 linhas`: com 200 transações, `virtualize` não é passado.
  - `virtualiza acima de 200`: com 201, `virtualize` é passado.
  - `grupos e deslize com 300 linhas` (Review Focus 5): o gêmeo do telefone ainda monta os cartões por dia e a linha ainda tem as ações de deslize.
- [ ] **Step 2:** `npx vitest run src/components/transactions/transacoes-tabela.test.ts` → FAIL.
- [ ] **Step 3:** passar `virtualize={linhas.length > LIMIAR_DE_VIRTUALIZACAO ? {} : undefined}`. Se o gêmeo do telefone não aceitar virtualização com `mobileGroups="inset"`, parar e perguntar.
- [ ] **Step 4:** o mesmo comando → PASS.
- [ ] **Step 5:** medir com 2.000 transações o tempo de montar a lista, antes e depois, e escrever os dois números no commit `perf: virtualiza Transações acima de 200 linhas`.

### Task 7: conferência final

- [ ] **Step 1:** Playwright com iPhone emulado e rede "Slow 4G": lançar, excluir e marcar como pago aparecem em menos de 100 ms; trocar de aba depois da primeira visita não mostra esqueleto.
- [ ] **Step 2:** derrubar a rede no meio de uma escrita: o item continua na tela e entra na fila offline.
- [ ] **Step 3:** `graphify update .` (se instalado) e o resumo das medições para o dono.
