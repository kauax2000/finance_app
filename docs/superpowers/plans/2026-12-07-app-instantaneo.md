# App que parece instantâneo: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** fazer o app responder na hora a cada toque, aplicando as dicas do reel "10/10 aspects of a disgustingly fast app" que ainda faltam: atualização otimista em todas as ações, pré-carga no telefone, listas longas virtualizadas e imagens leves com borrão.

**Architecture:** nada muda de tela nem de jornada; muda quando o dado aparece. As escritas passam a gravar primeiro no cache do TanStack Query (`setQueryData`) e confirmar com o servidor depois, desfazendo se ele recusar. A barra de baixo do telefone reaproveita o `prefetchNavRouteHref` da barra lateral. As listas longas ligam o `virtualize` que o `DataTable` já tem. As imagens passam pelo `next/image`.

**Tech Stack:** Next 16, React 19, TanStack Query (com o cache persistido no IndexedDB, `src/lib/queries/idb-persister.ts`), TanStack Table + `@tanstack/react-virtual`, Supabase, Vitest.

## Ponto de partida (medido em 07/12/2026)

| # | Dica do vídeo | Hoje | Neste plano |
|---|---|---|---|
| 1 | Esqueleto em vez de roda | Feito (`loading.tsx` + `AdiarMontagem`) | — |
| 2 | Atualização otimista | Só em `categories/page-client.tsx` e `members/page-client.tsx` | Tasks 1–3 |
| 3 | Cache primeiro | Feito (`persist.ts`, `idb-persister.ts`) | — |
| 4 | Borrão nas imagens | Não tem | Task 6 |
| 5 | Busca com espera e cancelamento | Feito: `use-transactions-search.ts` (`abortSignal`) e `use-command-search.ts` (`AbortController`) | — |
| 6 | Virtualizar listas longas | O `DataTable` tem `virtualize`, mas nenhuma tela liga | Task 5 |
| 7 | Imagem moderna no tamanho certo | 7 `<img>` crus fora do catálogo | Task 6 |
| 8 | Pré-carregar a próxima tela | Só a barra lateral do desktop (`sidebar-route-prefetch.ts`) | Task 4 |
| 9 | Fonte pré-carregada | Feito (`next/font`) | — |
| 10 | `pointerdown` em vez de `click` | **Fora do plano, por decisão do dono**: dispara ação no dedo que só ia rolar | — |

## Global Constraints

- Nenhuma tela, rota, destino ou texto muda: não é mudança de jornada, então o `JORNADAS.md` e o Atlas ficam como estão.
- Otimista sempre com volta: `onMutate` guarda o cache anterior, o erro o devolve e mostra o toast de erro de `@/lib/toast`, e o fim invalida a chave (`invalidate-workspace-data.ts`). Nada de toast "Salvo" novo.
- Espelhe o padrão que já existe em `src/app/(app)/categories/page-client.tsx` antes de escrever outro (regra do projeto: copiar o padrão existente).
- A fila offline continua valendo: uma escrita feita sem rede segue para a fila como hoje, e o otimista só antecipa o que a tela mostra.
- `src/components/ui/` só muda com o registro completo (invariante 8). Este plano não deve precisar mudar nada lá; se precisar, pare e pergunte.
- Git: `git add` só por caminho explícito. Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Depois de cada task: `npx tsc --noEmit && npm run lint && npm run test:unit`.

## Review Focus

1. Erro do servidor numa escrita otimista: a tela volta ao estado de antes, sem item fantasma, e mostra o erro. Teste em cada task otimista.
2. Duas escritas seguidas na mesma lista (editar e logo excluir): o `cancelQueries` no `onMutate` impede que um refetch antigo pise na segunda.
3. Pré-carga no telefone só no `pointerdown`/foco da aba, nunca em toda renderização, e sem pré-carregar sob economia de dados (`navigator.connection.saveData`).
4. Lista virtualizada: Ctrl+F do navegador e o leitor de tela perdem as linhas fora da tela. Ligar só acima de um limiar de linhas (proposta: 200).
5. `next/image` com URL do Supabase Storage: o domínio precisa estar em `images.remotePatterns` do `next.config.ts`, e o anexo privado (URL assinada) não pode ir para o cache do otimizador.

---

### Task 1: inventário das escritas

**Files:**
- Create: `docs/superpowers/specs/2026-12-07-escritas-otimistas.md`

- [ ] **Step 1:** listar toda escrita do app (`.insert(`, `.update(`, `.delete(`, `.rpc(` e as Edge Functions chamadas de tela), por arquivo, com a chave de query que ela invalida e se já é otimista. Ponto de partida: `transaction-form-persistence.ts`, `use-transactions-list-controller.ts`, `transacoes-tabela.tsx`, `category-create-dialog.tsx`, `reserva-dialog.tsx`, `workspace-invite-dialog.tsx`, `notifications-ui-provider.tsx`, `lancar-ao-pagar.ts`, `use-importar-extrato.ts`, contas a pagar, assinaturas e cartões.
- [ ] **Step 2:** marcar cada uma como **otimista** (a pessoa espera ver na hora: lançar, editar, excluir, marcar como pago, pausar assinatura, mudar categoria, ler notificação) ou **fica esperando** (importar extrato, convite, excluir conta, pagamento de plano: o resultado depende do servidor).
- [ ] **Step 3:** levar a tabela ao dono antes da Task 2.
- [ ] **Step 4:** commit.

### Task 2: um ajudante para o otimista

**Files:**
- Create: `src/lib/queries/otimista.ts`
- Test: `src/lib/queries/otimista.test.ts`

**Interfaces:**
- Produces: `escreverOtimista<T>({ queryClient, chaves, aplicar, escrever, mensagemDeErro }): Promise<void>`. Cancela as queries das `chaves`, guarda os dados, aplica `aplicar(anterior)` em cada uma, roda `escrever()`; no erro devolve os dados guardados e mostra o toast; no fim invalida as `chaves`.

- [ ] **Step 1: testes** com um `QueryClient` real:
  - sucesso: o cache mostra o novo antes de `escrever` resolver, e as chaves são invalidadas no fim;
  - erro: o cache volta igual ao de antes e o toast de erro é chamado uma vez;
  - duas chamadas seguidas: a segunda vê o resultado da primeira.
- [ ] **Step 2:** `npx vitest run src/lib/queries/otimista.test.ts` → FALHA.
- [ ] **Step 3:** implementar, extraindo o que `categories/page-client.tsx` já faz.
- [ ] **Step 4:** o mesmo comando → PASSA. Migrar `categories/page-client.tsx` e `members/page-client.tsx` para o ajudante, com os testes atuais passando sem edição.
- [ ] **Step 5:** commit.

### Task 3: as escritas otimistas, uma área por commit

**Files:** os da coluna "otimista" da Task 1.

- [ ] **Step 1:** Transações: lançar, editar, excluir (uma e em lote) e mudar categoria. Teste por ação: o item aparece/some antes da resposta e volta no erro.
- [ ] **Step 2:** Contas a pagar e cartões: marcar e desmarcar como pago, "Já paguei".
- [ ] **Step 3:** Assinaturas: pausar, retomar e excluir.
- [ ] **Step 4:** Notificações: marcar como lida e marcar todas.
- [ ] **Step 5:** checagens globais e um commit por área.

### Task 4: pré-carga na barra de baixo do telefone

**Files:**
- Modify: `src/components/layout/mobile-bottom-nav.tsx`
- Test: `src/components/layout/mobile-bottom-nav.test.ts`

- [ ] **Step 1: teste:** o `pointerdown` e o foco numa aba chamam `prefetchNavRouteHref` com o `href` dela uma vez; a aba ativa não pré-carrega; com `saveData` nada é chamado.
- [ ] **Step 2:** rodar → FALHA.
- [ ] **Step 3:** ligar o mesmo `prefetchNavRouteHref` da `app-sidebar.tsx` no `pointerdown` e no `focus` de cada `BottomBarTab` (só busca de dado: a navegação continua no clique).
- [ ] **Step 4:** fazer o mesmo nas linhas da página `/me` que levam a Cartões, Contas a pagar e Assinaturas.
- [ ] **Step 5:** rodar → PASSA. Commit.

### Task 5: virtualizar as listas longas

**Files:**
- Modify: `src/components/transactions/transacoes-tabela.tsx` (e outras que a medição apontar)

- [ ] **Step 1:** medir com 2.000 transações de teste: o tempo de montar a lista e de rolar, antes da mudança.
- [ ] **Step 2:** ligar `virtualize` no `DataTable` só acima de 200 linhas, desktop e gêmeo do telefone (confirmar que o `mobileGroups="inset"` e o `mobileSwipe` funcionam virtualizados; se não, parar e perguntar).
- [ ] **Step 3:** medir de novo e anotar os números no commit.
- [ ] **Step 4:** checagens globais. Commit.

### Task 6: imagens leves com borrão

**Files:**
- Modify: `dashboard-recent-transactions.tsx`, `edit-profile-dialog.tsx`, `visualizador-de-anexo.tsx`, `lancamento-inteligente.tsx` e, com o registro do design system, `ui/card.tsx` e `ui/onboarding.tsx`
- Modify: `next.config.ts` (`images.remotePatterns` do Supabase Storage)

- [ ] **Step 1:** para cada `<img>`, decidir: `next/image` com `sizes` certo; ou fica `<img>` (prévia local de upload em `blob:`, URL assinada de anexo privado), com o motivo num comentário.
- [ ] **Step 2:** o borrão enquanto carrega usa o `Skeleton` do design system por baixo da imagem (sem cor crua), e a imagem entra esmaecendo.
- [ ] **Step 3:** `npm run ds:audit` nos arquivos tocados e checagens globais.
- [ ] **Step 4:** commit.

### Task 7: conferência final

- [ ] **Step 1:** no telefone (Playwright, iPhone emulado), com a rede em "Slow 4G": lançar, excluir e marcar como pago aparecem na hora; trocar de aba não mostra esqueleto depois da primeira visita.
- [ ] **Step 2:** com a rede desligada no meio de uma escrita: a tela volta e o erro aparece.
- [ ] **Step 3:** `graphify update .` e um resumo para o dono do que foi medido.
