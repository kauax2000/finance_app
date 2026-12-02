# Cartões — painéis compactos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar os três painéis da lista de Cartões (Pagar, Limite, Gasto) com três linhas cada — cabeçalho com a ação, número, contexto — e altura de conteúdo (~148px no desktop, hoje 286px).

**Architecture:** Muda só `src/components/credit-cards/cartoes-paineis.tsx` e o teste dele. As contas (`src/lib/credit-cards/painel.ts`) e a página não mudam.

**Tech Stack:** React 19, TypeScript, Vitest (`renderToStaticMarkup`), design system em `src/components/ui/`.

**Spec:** `docs/superpowers/specs/2026-12-02-cartoes-paineis-compactos-design.md` (mockup: `docs/design/cartoes/paineis-compactos.html`, opção 1).

## Global Constraints

- Worktree `finance-app-cartoes`, branch `cartoes-redesign`. Não tocar `AGENTS.md`, `CLAUDE.md`, `graphify-out/graph.json`.
- Tokens do design system, nenhuma cor crua; Heroicons pelo tamanho; o `Button size="sm"` já alcança 44px no toque — não sobrescrever a altura dele.
- As regras de hoje continuam: "Já paguei" grava pelo `pagarFaturaDoPainel` com `pagando` travando o botão; "ver todas" leva a `/bills?modo=pendentes` só com 2+ faturas; "Cadastrar limite" só quando nenhum cartão ativo tem limite (link `?editar=1` para um, menu com os nomes para vários); comparação do Gasto e "Primeira fatura destes cartões" como estão; ladrilhos e tons como estão.
- Copy: botão **"Já paguei"** com `aria-label` "Já paguei a fatura de <mês>" (o mês do fechamento por extenso, como hoje); contexto do Pagar "N faturas · a mais antiga venceu DD/MM" + " · " + link "ver todas" (2+).

## Review Focus

1. **Painel de três colunas estreito (~190px a 800px de janela):** o cabeçalho não pode cortar nem empurrar o título; a ação cabe ao lado do título ou quebra para a linha de baixo sem sair do cartão.
2. **Telefone:** no carrossel, cada painel tem a altura do próprio conteúdo (sem esticar ao mais alto).
3. **Limite com limite cadastrado:** a barra fica sob o contexto e o painel não volta a ter vão.

---

### Task 1: Os painéis compactos

**Files:**
- Modify: `src/components/credit-cards/cartoes-paineis.tsx`
- Test: `src/components/credit-cards/cartoes-paineis.test.ts`

**Interfaces:** `CartoesPaineis` e os exports `PainelPagar`, `PainelLimite`, `PainelGasto` mantêm as assinaturas.

**Regras:**
- Cada painel: `CardHeader` com o ladrilho e o título (como hoje) e a ação em `CardAction` (`size="sm"`): Pagar → "Já paguei" (`primary`); Limite → "Cadastrar limite" (`secondary`, link ou menu); Gasto → nenhuma. Depois o número (`MoneyDisplay` no corpo de 24px) e uma linha de contexto. Nada empurrado para o pé: sai o `h-full`/`mt-auto` que cria o vão.
- Pagar: "ver todas" sai do cabeçalho e vira link `tertiary`/`underline` no fim da linha de contexto (2+ faturas).
- Limite com limite: `LimitBar` sob o contexto.
- Gasto: número e linha de comparação à esquerda; a miniatura (`ChartBars`, mesma configuração de hoje) à direita do número, altura ~32px (`h-8`), largura ~88px, sem os rótulos do eixo X (`xTicks={[]}` ou a prop equivalente do `ChartBars`); o nome acessível do gráfico continua listando os meses.
- Grade: `md:grid-cols-3 md:items-start`; carrossel: itens alinhados pelo topo.

- [ ] **Step 1: Atualizar os testes**: o botão "Já paguei" está dentro do `card-header` e tem `aria-label="Já paguei a fatura de setembro"`; "ver todas" está fora do `card-header` (na linha de contexto) e só com 2+ faturas; "Cadastrar limite" no `card-header`; o Gasto não tem botão; nenhum painel tem `mt-auto`.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run src/components/credit-cards/cartoes-paineis.test.ts`.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar**; `npx tsc --noEmit -p .`; `npx eslint` nos dois arquivos; `npm run ds:audit -- src/components/credit-cards/cartoes-paineis.tsx`.
- [ ] **Step 5: Commit** — `feat(cartoes): os três painéis compactos`.
